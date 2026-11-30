# Windows local speech synthesis only; no network service or API key is used.
# Generates missing clips and preserves existing recordings.
$ErrorActionPreference='Stop'
$courseRoot=Split-Path $PSScriptRoot -Parent
$courses=Get-Content -LiteralPath (Join-Path $courseRoot 'Data/course.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$audioRoot=Join-Path $courseRoot 'wwwroot/study/audio'
New-Item -ItemType Directory -Path $audioRoot -Force | Out-Null
$voice=New-Object -ComObject SAPI.SpVoice
$voices=@($voice.GetVoices())
$korean=$voices | Where-Object {$_.GetAttribute('Language') -match '(^|;)0?412(;|$)'} | Select-Object -First 1
if(!$korean){throw 'A Korean Windows speech voice is required. Install a Korean speech voice before running this script.'}
$voice.Voice=$korean
$voice.Rate=-2
$created=0
foreach($course in $courses){
    foreach($item in $course.items){
        if($item.id -notmatch '^[a-z0-9-]+$'){throw 'Invalid dictation item ID'}
        $file=Join-Path $audioRoot ($item.id+'.wav')
        if(Test-Path -LiteralPath $file){continue}
        $stream=New-Object -ComObject SAPI.SpFileStream
        $stream.Format.Type=22
        $stream.Open($file,3,$false)
        try{$voice.AudioOutputStream=$stream;$null=$voice.Speak($item.answer)}finally{$stream.Close()}
        if((Get-Item -LiteralPath $file).Length -lt 1024){throw ('Speech output is too short: '+$item.id)}
        $created++
    }
}
Write-Output ('Created '+$created+' Korean dictation WAV clips; existing clips preserved.')
