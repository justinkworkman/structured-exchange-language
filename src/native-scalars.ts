// Experimental native scalar model; not a stable language contract.
export type NativeKind = "date" | "timestamp" | "int" | "decimal";
export type NativeScalar = Readonly<
  {kind:"date"; year:number; month:number; day:number} |
  {kind:"timestamp"; year:number; month:number; day:number; hour:number; minute:number; second:number; nanosecond:number} |
  {kind:"int"; value:bigint} |
  {kind:"decimal"; coefficient:bigint; scale:number}
>;
export type ExtendedValue = null | boolean | number | string | NativeScalar | ExtendedValue[] | {[key:string]:ExtendedValue};
export const defaultExactNumberDigits = 4096;
export class ExactNumberLimitError extends RangeError {
  readonly limit = "maxExactNumberDigits";
  constructor(){super("Resource limit exceeded: maxExactNumberDigits");this.name="ExactNumberLimitError";}
}
// Presence is the private brand; zero is valid metadata for temporal scalars.
const native = new WeakMap<object,number>();
export function nativeExactDigits(value:NativeScalar):number {const digits=native.get(value);if(digits===undefined)throw new TypeError("Expected native scalar");return digits;}
export function isNativeScalar(value:unknown):value is NativeScalar {
  return typeof value==="object" && value!==null && native.has(value);
}
function seal<T extends NativeScalar>(value:T,digits=0):T {Object.freeze(value);native.set(value,digits);return value;}
function invalid():never {throw new SyntaxError("Invalid native scalar payload");}
function days(y:number,m:number):number {
  return m===2 ? (y%4===0&&(y%100!==0||y%400===0)?29:28) : [31,0,31,30,31,30,31,31,30,31,30,31][m-1];
}
function validDate(y:number,m:number,d:number):boolean {return y>=1&&y<=9999&&m>=1&&m<=12&&d>=1&&d<=days(y,m);}
const datePattern=/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/;
const timestampPattern=/^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:\.([0-9]{1,9}))?(Z|([+-])([0-9]{2}):([0-9]{2}))$/;
export function parseNativeScalar(kind:NativeKind,payload:string,maxDigits=defaultExactNumberDigits):NativeScalar {
  if(!Number.isSafeInteger(maxDigits)||maxDigits<0)throw new TypeError("Invalid maxExactNumberDigits");
  if(typeof payload!=="string"||/[\r\n]/.test(payload))invalid();
  if(kind==="date"){
    const m=datePattern.exec(payload);if(!m)invalid();
    const [year,month,day]=m.slice(1).map(Number);
    if(!validDate(year,month,day))invalid();
    return seal({kind,year,month,day});
  }
  if(kind==="timestamp"){
    const m=timestampPattern.exec(payload);if(!m)invalid();
    let [year,month,day,hour,minute,second]=m.slice(1,7).map(Number);
    if(!validDate(year,month,day)||hour>23||minute>59||second>59)invalid();
    const nanosecond=Number((m[7]??"").padEnd(9,"0"));
    if(m[8]!=="Z"){
      const h=Number(m[10]),n=Number(m[11]);
      if(h>14||n>59||(h===14&&n!==0)||m[8]==="-00:00")invalid();
      let minutes=hour*60+minute-(m[9]==="+"?1:-1)*(h*60+n);
      if(minutes<0){minutes+=1440;if(--day===0){if(--month===0){month=12;year--;}day=days(year,month);}}
      else if(minutes>=1440){minutes-=1440;if(++day>days(year,month)){day=1;if(++month===13){month=1;year++;}}}
      if(!validDate(year,month,day))invalid();
      hour=Math.floor(minutes/60);minute=minutes%60;
    }
    return seal({kind,year,month,day,hour,minute,second,nanosecond});
  }
  if(kind!=="int"&&kind!=="decimal")invalid();
  const pattern=kind==="int"?/^-?(?:0|[1-9][0-9]*)$/:/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/;
  if(!pattern.test(payload))invalid();
  const negative=payload.startsWith("-");
  const unsigned=negative?payload.slice(1):payload;
  if(kind==="int"){
    if(unsigned.length>maxDigits)throw new ExactNumberLimitError();
    return seal({kind,value:BigInt(payload)},unsigned.length);
  }
  const [whole,fraction=""]=unsigned.split(".");
  if(whole.length+fraction.length>maxDigits)throw new ExactNumberLimitError();
  const trimmed=fraction.replace(/0+$/,"");
  const coefficient=BigInt((negative?"-":"")+whole+trimmed);
  return seal({kind,coefficient,scale:coefficient===0n?0:trimmed.length},coefficient===0n?1:whole.length+trimmed.length);
}
const pad=(n:number,width=2)=>String(n).padStart(width,"0");
export function nativePayload(value:NativeScalar,maxDigits?:number):string {
  const digits=nativeExactDigits(value);
  if(maxDigits!==undefined&&digits>maxDigits)throw new ExactNumberLimitError();
  if(value.kind==="int")return String(value.value);
  if(value.kind==="decimal"){
    const sign=value.coefficient<0n?"-":"";
    const digits=String(value.coefficient<0n?-value.coefficient:value.coefficient).padStart(value.scale+1,"0");
    return sign+(value.scale?digits.slice(0,-value.scale)+"."+digits.slice(-value.scale):digits);
  }
  const date=pad(value.year,4)+"-"+pad(value.month)+"-"+pad(value.day);
  if(value.kind==="date")return date;
  const fraction=pad(value.nanosecond,9).replace(/0+$/,"");
  return date+"T"+pad(value.hour)+":"+pad(value.minute)+":"+pad(value.second)+(fraction?"."+fraction:"")+"Z";
}
export function nativeInline(value:NativeScalar):string {
  const payload=nativePayload(value);
  return "@"+value.kind+"("+(value.kind==="date"||value.kind==="timestamp"?JSON.stringify(payload):payload)+")";
}
