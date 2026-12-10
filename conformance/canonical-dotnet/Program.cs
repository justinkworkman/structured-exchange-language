using System.Text.Json;
using Sxl;
using System.Text;
using var doc=JsonDocument.Parse(File.ReadAllText(args[0]));
var output=doc.RootElement.EnumerateArray().Select(v=>Convert.ToHexString(new UTF8Encoding(false,true).GetBytes(SxlCodec.Canonicalize(SxlCodec.Parse(v.GetProperty("sxl").GetString()!))))).ToArray();
File.WriteAllText(args[1],JsonSerializer.Serialize(output));
