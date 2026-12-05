cd D:\Projects\NodeJS\Murojaah
Remove-Item downloadwbwjuz129.log, downloadwbwjuz129.err.log -ErrorAction SilentlyContinue
$result = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = 'cmd /c cd /d D:\Projects\NodeJS\Murojaah && node scripts/downloadaudiowbwjuz129.mjs > downloadwbwjuz129.log 2> downloadwbwjuz129.err.log'; CurrentDirectory = 'D:\Projects\NodeJS\Murojaah' }
"ReturnValue: $($result.ReturnValue) ProcessId: $($result.ProcessId)"
