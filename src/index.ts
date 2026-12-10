import { isNativeScalar, parseNativeScalar, nativePayload, ExactNumberLimitError, defaultExactNumberDigits, type NativeKind, type ExtendedValue } from "./native-scalars.js";
export * from "./native-scalars.js";
export const defaultLimits = Object.freeze({maxInputBytes:16777216,maxOutputBytes:16777216,maxDepth:128,maxNodes:1000000,maxStringLength:1048576,maxArrayElements:100000,maxObjectMembers:10000,maxTableRows:100000,maxTableColumns:1024,maxExactNumberDigits:defaultExactNumberDigits});
export type ResourceLimits = { [K in keyof typeof defaultLimits]?: number };
export interface ParseOptions { limits?: ResourceLimits }
export interface StringifyOptions extends ParseOptions { tables?: boolean; structural?: boolean }
type LimitName = keyof typeof defaultLimits;
export class ResourceLimitError extends RangeError {
  constructor(public readonly limit: LimitName) { super("Resource limit exceeded: "+limit); this.name="ResourceLimitError"; }
}
function policy(options?: ResourceLimits): Record<LimitName,number> {
  const result = {...defaultLimits} as Record<LimitName,number>;
  for (const [k,v] of Object.entries(options ?? {})) {
    if (!Object.hasOwn(defaultLimits,k) || !Number.isSafeInteger(v) || v<0 || (k==="maxDepth" && v>128)) throw new TypeError("Invalid resource limit: "+k);
    result[k as LimitName]=v;
  }
  return result;
}
// ASCII fast path avoid a JS loop over common payloads.
const nonAscii = /[^\x00-\x7f]/;
function utf8(s:string):number {
  if (!nonAscii.test(s)) return s.length;
  let n=s.length;
  for(let i=0;i<s.length;i++){
    const c=s.charCodeAt(i);
    if(c<128)continue;
    if(c<2048)n++;
    else if(c>=0xd800&&c<=0xdbff&&s.charCodeAt(i+1)>=0xdc00&&s.charCodeAt(i+1)<=0xdfff){n+=2;i++;}
    else n+=2;
  }
  return n;
}
class Budget {
  private nodes=0;
  private bytes=0;
  private readonly maxDepth:number;
  private readonly maxNodes:number;
  private readonly maxStringLength:number;
  private readonly maxOutputBytes:number;
  constructor(private readonly limits:Record<LimitName,number>){
    this.maxDepth=limits.maxDepth;this.maxNodes=limits.maxNodes;this.maxStringLength=limits.maxStringLength;this.maxOutputBytes=limits.maxOutputBytes;
  }
  check(k:LimitName,n:number):void {if(n>this.limits[k])throw new ResourceLimitError(k);}
  node(depth:number):void {if(depth>this.maxDepth)throw new ResourceLimitError("maxDepth");if(++this.nodes>this.maxNodes)throw new ResourceLimitError("maxNodes");}
  remainingNodes(n:number):void {if(n>this.maxNodes-this.nodes)throw new ResourceLimitError("maxNodes");}
  string(s:string):string {if(s.length>this.maxStringLength)throw new ResourceLimitError("maxStringLength");return s;}
  output(s:string):string {this.bytes+=s.length===1&&s.charCodeAt(0)<128?1:utf8(s);if(this.bytes>this.maxOutputBytes)throw new ResourceLimitError("maxOutputBytes");return s;}
}
export type Value = ExtendedValue;
const ident = /^[A-Za-z_][A-Za-z0-9_]*$/;
const reserved = new Set(["true","false","null","NaN","Infinity"]);
const bare = (s: string): boolean => ident.test(s) && !reserved.has(s);
class Parser {
  private i = 0;
  constructor(private readonly s: string, private readonly budget: Budget, private readonly exactDigits: number) {}
  private fail(message: string): never { throw new SyntaxError(message + " at offset " + this.i); }
  private ws(): boolean {
    let newline = false;
    while (this.i < this.s.length) {
      const c = this.s.charCodeAt(this.i);
      if (c !== 32 && c !== 9 && c !== 13 && c !== 10) break;
      if (c === 10) newline = true;
      this.i++;
    }
    return newline;
  }
  private match(re: RegExp): string | undefined {
    re.lastIndex = this.i;
    const m = re.exec(this.s);
    if (!m) return undefined;
    this.i = re.lastIndex;
    return m[0];
  }
  private readonly quoted = /"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*"/y;
  private readonly word = /[A-Za-z_][A-Za-z0-9_]*/y;
  private readonly number = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  private take(t: string): boolean { this.ws(); if (!this.s.startsWith(t,this.i)) return false; this.i += t.length; return true; }
  private need(t: string): void { if (!this.take(t)) this.fail("Expected " + t); }
  private string(): string {
    this.ws();
    const m = this.match(this.quoted);
    if (m === undefined) this.fail("Invalid string");
    return this.budget.string(m.includes("\\") ? JSON.parse(m) : m.slice(1,-1));
  }
  private key(): string {
    this.ws(); if (this.s[this.i] === '"') return this.string();
    const m = this.match(this.word);
    if (m === undefined) this.fail("Expected key");
    return this.budget.string(m);
  }
  private declaration(): {kind:NativeKind; nullable:boolean} {
    this.ws(); const kind=this.match(this.word);
    if(kind!=="date"&&kind!=="timestamp"&&kind!=="int"&&kind!=="decimal")this.fail("Unknown native type");
    return {kind,nullable:this.take("?")};
  }
  private payload(kind:NativeKind, quoted:boolean, nullable=false): ExtendedValue {
    this.ws();
    const token=this.match(quoted?/"[0-9T Z:+.\-]*"/y:/[^ \t\r\n,|\])]+/y);
    if(token===undefined)this.fail("Expected native payload");
    if(nullable&&token==="null")return null;
    return parseNativeScalar(kind,quoted?token.slice(1,-1):token,this.exactDigits);
  }
  private typedCell(decl:{kind:NativeKind;nullable:boolean}|undefined,depth:number):ExtendedValue {
    if(!decl)return this.value(depth);
    this.budget.node(depth);
    return this.payload(decl.kind,false,decl.nullable);
  }
  private value(depth: number): ExtendedValue {
    if (depth > 128) this.fail("Nesting limit");
    this.budget.node(depth);
    this.ws();
    if (this.s[this.i] === '"') return this.string();
    if (this.s[this.i] === "{") { this.i++;
      const pairs: [string, ExtendedValue][] = []; const seen = new Set<string>();
      if (!this.take("}")) {
        do { this.budget.check("maxObjectMembers",pairs.length+1); const k = this.key(); if (seen.has(k)) this.fail("Duplicate key"); seen.add(k); this.need(":"); pairs.push([k,this.value(depth+1)]); } while (this.take(","));
        this.need("}");
      }
      return Object.fromEntries(pairs);
    }
    if (this.s[this.i] === "[") { this.i++;
      const a: ExtendedValue[] = [];
      if (!this.take("]")) { do { this.budget.check("maxArrayElements",a.length+1); a.push(this.value(depth+1)); } while (this.take(",")); this.need("]"); }
      return a;
    }
    if(this.s[this.i]==="@"&&!this.s.startsWith("@table",this.i)){
      this.i++; const tag=this.match(this.word);
      this.need("(");
      if(tag==="array"){
        const decl=this.declaration();this.need(")");this.need("[");
        const values:ExtendedValue[]=[];
        if(!this.take("]")){
          do {this.budget.check("maxArrayElements",values.length+1);values.push(this.typedCell(decl,depth+1));}while(this.take(","));
          this.need("]");
        }
        return values;
      }
      if(tag!=="date"&&tag!=="timestamp"&&tag!=="int"&&tag!=="decimal")this.fail("Unknown native tag");
      const result=this.payload(tag,tag==="date"||tag==="timestamp");this.need(")");return result;
    }
    if (this.s.startsWith("@table",this.i)) { this.i += 6;
      this.need("("); this.budget.check("maxTableColumns",1); this.budget.check("maxObjectMembers",1); const declarations: ({kind:NativeKind;nullable:boolean}|undefined)[]=[];
      const column=()=>{const k=this.key();declarations.push(this.exactDigits!==undefined&&this.take(":")?this.declaration():undefined);return k;};
      const keys = [column()];
      while (this.take(",")) { this.budget.check("maxTableColumns",keys.length+1); this.budget.check("maxObjectMembers",keys.length+1); keys.push(column()); }
      if (new Set(keys).size !== keys.length) this.fail("Duplicate column");
      this.need(")"); this.need("["); const rows: ExtendedValue[] = [];
      if (this.take("]")) return rows;
      while (true) {
        this.budget.check("maxTableRows",rows.length+1); this.budget.check("maxArrayElements",rows.length+1); this.budget.node(depth+1);
        const cells = [this.typedCell(declarations[0],depth+2)];
        for (let j=1;j<keys.length;j++) { this.need("|"); cells.push(this.typedCell(declarations[j],depth+2)); }
        rows.push(Object.fromEntries(keys.map((k,j)=>[k,cells[j]])));
        const space = this.ws();
        if (this.take("]")) return rows;
        if (!space) this.fail("Expected newline between rows");
      }
    }
    const token = this.match(this.word);
    if (token !== undefined) {
      if (token === "true") return true;
      if (token === "false") return false;
      if (token === "null") return null;
      if (reserved.has(token)) this.fail("Expected value");
      return this.budget.string(token);
    }
    const m = this.match(this.number);
    if (m === undefined) this.fail("Expected value");
    const v = Number(m);
    if (!Number.isFinite(v)) this.fail("Nonfinite number");
    return v;
  }
  parse(): ExtendedValue { const v = this.value(0); this.ws(); if (this.i !== this.s.length) this.fail("Unexpected input"); return v; }
}
export function parse(s: string, options: ParseOptions = {}): Value { const limits=policy(options.limits); const b=new Budget(limits); b.check("maxInputBytes",s.length); if(s.length>Math.floor(limits.maxInputBytes/3))b.check("maxInputBytes",utf8(s)); return new Parser(s,b,limits.maxExactNumberDigits).parse(); }
const key = (k: string) => ident.test(k) ? k : JSON.stringify(k);
function record(v: Value): v is {[key:string]:Value} { return v !== null && typeof v === "object" && !isNativeScalar(v) && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null); }
export function stringify(v: Value, options: boolean | StringifyOptions = true): string {
  return encode(v,options,false);
}
/** Canonical Encoding Profile 1 (sxl-core-0.2-canonical-1). */
export interface CanonicalOptions extends ParseOptions { profile?: "sxl-core-0.2-canonical-1" | "sxl-core-0.3-canonical-1" }
export function canonicalize(v: Value, options: CanonicalOptions = {}): string {
  if(options.profile!==undefined&&options.profile!=="sxl-core-0.2-canonical-1"&&options.profile!=="sxl-core-0.3-canonical-1")throw new TypeError("Unknown canonical profile");
  return encode(v,{limits:options.limits,tables:false},true,options.profile==="sxl-core-0.3-canonical-1");
}
function encode(v: Value, options: boolean | StringifyOptions, canonical: boolean, nativeAllowed=!canonical): string {
  const tables=typeof options==="boolean"?options:options.tables??true;
  const structural=!canonical&&(typeof options==="boolean"?options:options.structural??true);
  const limits=policy(typeof options==="boolean"?undefined:options.limits);
  const b=new Budget(limits);
  const active=new Set<object>();
  const chunks:string[]=[];
  const write=(s:string)=>{chunks.push(b.output(s));};
  const emitKey=(k:string)=>write(key(b.string(k)));
  type Declaration={kind:NativeKind;nullable:boolean;savings:number};
  function declaration(values:Value[],column?:string):Declaration|undefined {
    let kind:NativeKind|undefined,nullable=false,savings=0;
    for(let i=0;i<values.length;i++){
      const v=column===undefined?values[i]:(values[i] as {[key:string]:Value})[column];
      if(v===null){nullable=true;continue;}
      if(!isNativeScalar(v)||(kind!==undefined&&kind!==v.kind))return undefined;
      kind=v.kind;
      // All native payloads and tag punctuation are ASCII.
      savings+=kind.length+3+(kind==="date"||kind==="timestamp"?2:0);
    }
    return kind===undefined?undefined:{kind,nullable,savings};
  }
  const declText=(d:Declaration)=>d.kind+(d.nullable?"?":"");
  function emit(x:Value,depth:number,typed=false):void {
    if(depth>128)throw new RangeError("Nesting limit");
    b.node(depth);
    if(typeof x==="string"){b.string(x);write(bare(x)?x:JSON.stringify(x));return;}
    if(x===null){write("null");return;}
    if(typeof x==="boolean"){write(x?"true":"false");return;}
    if(typeof x==="number"){if(!Number.isFinite(x))throw new TypeError("Nonfinite number");write(Object.is(x,-0)?"-0":String(x));return;}
    if(typeof x!=="object")throw new TypeError("Unsupported value");
    if(!Array.isArray(x)&&isNativeScalar(x)){
      if(!nativeAllowed)throw new TypeError("Native scalar unsupported by canonical profile 1");
      let payload:string;
      try{payload=nativePayload(x,limits.maxExactNumberDigits);}catch(e){if(e instanceof ExactNumberLimitError)throw new ResourceLimitError("maxExactNumberDigits");throw e;}
      write(typed?payload:"@"+x.kind+"("+(x.kind==="date"||x.kind==="timestamp"?JSON.stringify(payload):payload)+")");return;
    }
    if(active.has(x))throw new TypeError("Cycle");
    active.add(x);
    try {
      if(Array.isArray(x)){
        b.check("maxArrayElements",x.length);
        for(let i=0;i<x.length;i++)if(!Object.hasOwn(x,i))throw new TypeError("Sparse array");
        b.remainingNodes(x.length);
        if(structural){
          const d=declaration(x);
          if(d&&d.savings>8+declText(d).length){
            write("@array("+declText(d)+")[");
            for(let i=0;i<x.length;i++){if(i)write(",");emit(x[i],depth+1,true);}
            write("]");return;
          }
        }
        const first=x[0];
        if(tables&&record(first)){
          const keys=Object.keys(first);
          b.check("maxObjectMembers",keys.length);
          const sameKeys=(r:Value):r is {[key:string]:Value}=>{
            if(!record(r))return false;
            const actual=Object.keys(r);
            if(actual.length!==keys.length)return false;
            for(let i=0;i<keys.length;i++)if(actual[i]!==keys[i])return false;
            return true;
          };
          if(keys.length&&x.every(sameKeys)){
            b.check("maxTableColumns",keys.length);b.check("maxTableRows",x.length);
            // Reject impossible node budgets before scanning candidate columns.
            b.remainingNodes(x.length*(keys.length+1));
            const rows:Value[]=x;
            const declarations=structural?keys.map(k=>{
              const d=declaration(rows,k);
              return d&&d.savings>1+declText(d).length?d:undefined;
            }):[];
            write("@table(");keys.forEach((k,i)=>{if(i)write(",");emitKey(k);const d=declarations[i];if(d)write(":"+declText(d));});write(")[\n");
            for(let i=0;i<x.length;i++){
              const row=x[i];if(!record(row))throw new TypeError("Unsupported table row");
              const r: {[key:string]:Value}=row;
              if(active.has(r))throw new TypeError("Cycle");
              b.node(depth+1);active.add(r);
              try{for(let j=0;j<keys.length;j++){if(j)write("|");emit(r[keys[j]],depth+2,declarations[j]!==undefined);}write("\n");}finally{active.delete(r);}
            }
            write("]");return;
          }
        }
        write("[");for(let i=0;i<x.length;i++){if(i)write(",");emit(x[i],depth+1);}write("]");return;
      }
      if(!record(x))throw new TypeError("Unsupported object");
      const obj: {[key:string]:Value}=x;
      const keys=Object.keys(obj);b.check("maxObjectMembers",keys.length);if(canonical)keys.sort();
      write("{");for(let i=0;i<keys.length;i++){if(i)write(",");const k=keys[i];emitKey(k);write(":");emit(obj[k],depth+1);}write("}");
    }finally{active.delete(x);}
  }
  emit(v,0);return chunks.join("");
}
/** JSON import rejects isolated UTF-16 surrogates, including escaped keys. */
export function fromJSON(json: string): string {
  const value = JSON.parse(json);
  // Inspect every lexical string, even members overwritten by JSON.parse.
  const strings = /"(?:[^"\\]|\\[\s\S])*"/g;
  for (const match of json.matchAll(strings)) {
    const decoded: string = JSON.parse(match[0]);
    for (let i = 0; i < decoded.length; i++) {
      const c = decoded.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff) {
        const next = decoded.charCodeAt(++i);
        if (!(next >= 0xdc00 && next <= 0xdfff)) throw new SyntaxError("Unpaired Unicode surrogate in JSON string");
      } else if (c >= 0xdc00 && c <= 0xdfff) {
        throw new SyntaxError("Unpaired Unicode surrogate in JSON string");
      }
    }
  }
  return stringify(value);
}
export class NativeJSONError extends TypeError {
  constructor(public readonly location:string){super("Native scalar cannot be projected to JSON at "+location);this.name="NativeJSONError";}
}
export function toJSON(sxl:string,options:{native?:"reject"|"string"}={}):string {
  if(options.native!==undefined&&options.native!=="reject"&&options.native!=="string")throw new TypeError("Unknown JSON projection");
  function project(v:Value,path:string):unknown {
    if(isNativeScalar(v)){if(options.native!=="string")throw new NativeJSONError(path);return nativePayload(v);}
    if(Array.isArray(v))return v.map((x,i)=>project(x,path+"/"+i));
    if(record(v))return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,project(x,path+"/"+k.replace(/~/g,"~0").replace(/\//g,"~1"))]));
    return v;
  }
  return JSON.stringify(project(parse(sxl),""));
}
