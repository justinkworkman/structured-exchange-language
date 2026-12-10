param([string]$Corpus,[string]$Output,[string]$Manifest)
$ErrorActionPreference='Stop'
Import-Module $Manifest -Force
$cases=Get-Content -LiteralPath $Corpus -Raw | ConvertFrom-Json -AsHashtable
$writer=[IO.StreamWriter]::new($Output,$false,[Text.UTF8Encoding]::new($false))
try {
 foreach($c in $cases.invalid){if(Test-Sxl -InputObject $c.sxl){throw "Invalid fixture accepted: $($c.id)"}}
 foreach($c in $cases.valid){
  if(!(Test-Sxl -InputObject $c.sxl)){throw "Valid fixture rejected: $($c.id)"}
  try {
   $v=ConvertFrom-Sxl -InputObject $c.sxl -AsHashtable -NoEnumerate
   foreach($tables in @($true,$false)){
    $s=ConvertTo-Sxl -InputObject $v -NoTables:(!$tables)
    $writer.WriteLine((ConvertTo-Json -Compress -InputObject @{id=$c.id;tables=$tables;sxl=$s}))
   }
  } catch { throw "Adapter fixture $($c.id): $_" }
 }
} finally {$writer.Dispose()}
$large=[object[]]::new(100001)
$rejected=$false
try {$null=ConvertTo-Sxl -InputObject $large} catch {if($_.Exception.Message -notmatch 'node limit'){throw};$rejected=$true}
if(!$rejected){throw 'Expected adapter node limit'}
Write-Host 'PowerShell policy: rejects 100001-element object array on serialization'
