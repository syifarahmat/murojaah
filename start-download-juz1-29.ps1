cd D:\Projects\NodeJS\Murojaah
Remove-Item download-juz1-29.log, download-juz1-29.err.log -ErrorAction SilentlyContinue
$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = 'cmd /c cd /d D:\Projects\NodeJS\Murojaah && node scripts/download-assets-juz1-29.mjs > download-juz1-29.log 2> download-juz1-29.err.log'; CurrentDirectory = 'D:\Projects\NodeJS\Murojaah' }
"ReturnValue: $($result.ReturnValue) ProcessId: $($result.ProcessId)"
