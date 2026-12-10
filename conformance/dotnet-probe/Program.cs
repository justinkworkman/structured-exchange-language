using System.Text.Json;
using Sxl;
using var suite=JsonDocument.Parse(File.ReadAllText(args[0]), new JsonDocumentOptions { MaxDepth = 256 });
using var output=new StreamWriter(args[1]);
foreach(var c in suite.RootElement.GetProperty("valid").EnumerateArray()){
 var id=c.GetProperty("id").GetString();
 var v=SxlCodec.Parse(c.GetProperty("sxl").GetString()!);
 foreach(var tables in new[]{true,false})
  output.WriteLine(JsonSerializer.Serialize(new{id,tables,sxl=SxlCodec.Stringify(v,tables)}));
}
var large="["+string.Join(",",Enumerable.Repeat("0",100001))+"]";
if(SxlCodec.Parse(large) is not System.Text.Json.Nodes.JsonArray a || a.Count!=100001) throw new Exception("Unexpected .NET array policy");
Console.WriteLine(".NET policy: accepts 100001-element array");
