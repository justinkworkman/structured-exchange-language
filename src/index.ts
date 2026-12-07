export type Value = null | boolean | number | string | Value[] | { [key: string]: Value };
const ident = /^[A-Za-z_][A-Za-z0-9_]*$/;
const reserved = new Set(["true","false","null","NaN","Infinity"]);
const bare = (s: string): boolean => ident.test(s) && !reserved.has(s);
class Parser {
  private i = 0;
  constructor(private readonly s: string, private readonly bareStrings = false) {}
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
    return m.includes("\\") ? JSON.parse(m) : m.slice(1,-1);
  }
  private key(): string {
    this.ws(); if (this.s[this.i] === '"') return this.string();
    const m = this.match(this.word);
    if (m === undefined) this.fail("Expected key");
    return m;
  }
  private value(depth: number): Value {
    if (depth > 128) this.fail("Nesting limit");
    this.ws();
    if (this.s[this.i] === '"') return this.string();
    if (this.s[this.i] === "{") { this.i++;
      const pairs: [string, Value][] = []; const seen = new Set<string>();
      if (!this.take("}")) {
        do { const k = this.key(); if (seen.has(k)) this.fail("Duplicate key"); seen.add(k); this.need(":"); pairs.push([k,this.value(depth+1)]); } while (this.take(","));
        this.need("}");
      }
      return Object.fromEntries(pairs);
    }
    if (this.s[this.i] === "[") { this.i++;
      const a: Value[] = [];
      if (!this.take("]")) { do { a.push(this.value(depth+1)); } while (this.take(",")); this.need("]"); }
      return a;
    }
    if (this.s.startsWith("@table",this.i) || (this.bareStrings && this.s.startsWith("@(",this.i))) { this.i += this.s.startsWith("@table",this.i) ? 6 : 1;
      this.need("("); const keys = [this.key()];
      while (this.take(",")) keys.push(this.key());
      if (new Set(keys).size !== keys.length) this.fail("Duplicate column");
      this.need(")"); this.need("["); const rows: Value[] = [];
      if (this.take("]")) return rows;
      while (true) {
        const cells = [this.value(depth+2)];
        for (let j=1;j<keys.length;j++) { this.need("|"); cells.push(this.value(depth+2)); }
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
      if (!this.bareStrings || reserved.has(token)) this.fail("Expected value");
      return token;
    }
    const m = this.match(this.number);
    if (m === undefined) this.fail("Expected value");
    const v = Number(m);
    if (!Number.isFinite(v)) this.fail("Nonfinite number");
    return v;
  }
  parse(): Value { const v = this.value(0); this.ws(); if (this.i !== this.s.length) this.fail("Unexpected input"); return v; }
}
export function parse(s: string, bareStrings = false): Value { return new Parser(s, bareStrings).parse(); }
const key = (k: string) => ident.test(k) ? k : JSON.stringify(k);
function record(v: Value): v is {[key:string]:Value} { return v !== null && typeof v === "object" && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null); }
export function stringify(v: Value, tables = true, compact = false, bareStrings = false, shortHeader = false): string {
  const active = new Set<object>();
  function emit(x: Value, depth: number): string {
    if (depth > 128) throw new RangeError("Nesting limit");
    if (typeof x === "string") return bareStrings && bare(x) ? x : JSON.stringify(x);
    if (x === null || typeof x === "boolean") return JSON.stringify(x);
    if (typeof x === "number") { if (!Number.isFinite(x)) throw new TypeError("Nonfinite number"); return Object.is(x,-0) ? "-0" : String(x); }
    if (typeof x !== "object") throw new TypeError("Unsupported value");
    if (active.has(x)) throw new TypeError("Cycle"); active.add(x);
    try {
      if (Array.isArray(x)) {
        const first = x[0];
        if (tables && record(first)) {
          const keys = Object.keys(first);
          if (keys.length && Array.from(x).every(r=>record(r)&&JSON.stringify(Object.keys(r))===JSON.stringify(keys))) {
            return (shortHeader ? "@(" : "@table(")+keys.map(key).join(",") + ")[\n"+x.map(r=>{ if (!record(r)) throw new TypeError("Unsupported table row"); if (active.has(r)) throw new TypeError("Cycle"); active.add(r); try { return keys.map(k=>emit(r[k],depth+2)).join(compact ? "|" : " | "); } finally { active.delete(r); } }).join("\n")+"\n]";
          }
        }
        return "["+Array.from(x,y=>emit(y,depth+1)).join(",")+"]";
      }
      if (Object.getPrototypeOf(x)!==Object.prototype && Object.getPrototypeOf(x)!==null) throw new TypeError("Unsupported object");
      return "{"+Object.entries(x).map(([k,y])=>key(k)+":"+emit(y,depth+1)).join(",")+"}";
    } finally { active.delete(x); }
  }
  return emit(v,0);
}
export function fromJSON(json: string): string { return stringify(JSON.parse(json)); }
export function toJSON(sxl: string, bareStrings = false): string { return JSON.stringify(parse(sxl, bareStrings)); }
