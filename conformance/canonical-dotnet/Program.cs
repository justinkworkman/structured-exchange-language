using System.Text.Json;
using Sxl;
using var doc=JsonDocument.Parse(File.ReadAllText(args[0]));
var output=doc.RootElement.EnumerateArray().Select(v=>SxlCodec.Canonicalize(SxlCodec.Parse(v.GetProperty("sxl").GetString()!))).ToArray();
File.WriteAllText(args[1],JsonSerializer.Serialize(output));
