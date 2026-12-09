Get-Content D:\Projects\NodeJS\Murojaah\download-juz1-29.log
Get-Content D:\Projects\NodeJS\Murojaah\download-juz1-29.err.log
$all = Get-ChildItem D:\Projects\NodeJS\Murojaah\public\audio\alafasy -Filter *.mp3
$j129 = $all | Where-Object { [int]$_.BaseName.Substring(0,3) -le 77 }
$j30 = $all | Where-Object { [int]$_.BaseName.Substring(0,3) -gt 77 }
$sum129 = ($j129 | Measure-Object Length -Sum).Sum
$sum30 = ($j30 | Measure-Object Length -Sum).Sum
$zero = ($all | Where-Object { $_.Length -eq 0 }).Count
$names129 = $j129.BaseName | Sort-Object
Write-Output "TOTAL: $($all.Count) | J1-29: $($j129.Count) bytes=$sum129 | J30: $($j30.Count) bytes=$sum30 | ZERO: $zero"
Write-Output "J1-29 range: $($names129[0]) .. $($names129[-1])"
$sample = $j129 | Get-Random -Count 5
foreach ($f in $sample) {
  $b = [System.IO.File]::ReadAllBytes($f.FullName)
  $isId3 = ($b[0] -eq 73) -and ($b[1] -eq 68) -and ($b[2] -eq 51)
  $isFrameSync = ($b[0] -eq 255) -and (($b[1] -band 224) -eq 224)
  $ok = $isId3 -or $isFrameSync
  Write-Output "$($f.Name) len=$($f.Length) headerOK=$ok"
}
