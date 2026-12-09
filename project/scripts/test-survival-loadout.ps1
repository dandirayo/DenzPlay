$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$rules = Join-Path $root 'games/Survival-Shooter/survivalshooter_fileproject/Assets/Scripts/Managers/SurvivalLoadout.cs'
if (-not ('SurvivalRunLoadout' -as [type])) {
    Add-Type -Path $rules
}

function Assert-Rule([bool]$Condition, [string]$Message) {
    if (-not $Condition) { throw $Message }
}

$run = [SurvivalRunLoadout]::new(0)
Assert-Rule ($run.ActiveWeapon -eq 0 -and $run.Energy -eq 0 -and $run.Charge -eq 0) 'A new run should start with an empty wallet and meter'
Assert-Rule (-not $run.TrySwitch(1, $false)) 'A locked weapon must not be equipped'
Assert-Rule (-not $run.TrySwitch(-1, $true)) 'Invalid weapon index must be rejected'
Assert-Rule ($run.TrySwitch(2, $true) -and $run.ActiveWeapon -eq 2) 'An unlocked weapon should equip'
Assert-Rule (-not $run.TryUpgrade(2, $true, $true)) 'An upgrade needs enough energy'

for ($i = 0; $i -lt 21; $i++) { $run.RecordKill($false) }
Assert-Rule ($run.PartsEarned -eq 21 -and $run.Energy -eq 21 -and $run.Charge -eq 100) 'Regular kills earn currency and cap the charge at 100'
foreach ($cost in @(4, 7, 10)) {
    Assert-Rule ($run.UpgradeCost(2, $true) -eq $cost) "Expected the next upgrade to cost $cost"
    Assert-Rule ($run.TryUpgrade(2, $true, $true)) "Expected $cost energy to buy an upgrade"
}
Assert-Rule ($run.Energy -eq 0 -and $run.Level(2, $true) -eq 3) 'Upgrade costs must be deducted exactly'
Assert-Rule ($run.ShotDamage(2) -eq 11 -and $run.ShotDamage(0) -eq 20) 'Damage upgrades must be scoped to their weapon'
Assert-Rule (-not $run.TryUpgrade(2, $true, $true)) 'The fourth upgrade must be rejected'

Assert-Rule (-not $run.TryUseUltimate($false)) 'Ultimate must preserve a full charge if no enemy is in range'
Assert-Rule ($run.TryUseUltimate($true) -and $run.Charge -eq 0) 'Ultimate must consume exactly one full charge'
for ($i = 0; $i -lt 4; $i++) { $run.RecordKill($true) }
Assert-Rule ($run.Energy -eq 4 -and $run.PartsEarned -eq 25 -and $run.Charge -eq 0) 'Ultimate kills should grant rewards without recharging'
Assert-Rule (-not $run.TryUpgrade(2, $false, $false) -and $run.Energy -eq 4) 'A locked weapon must not consume upgrade energy'
Assert-Rule ($run.TryUpgrade(2, $false, $true)) 'Speed upgrade should succeed once affordable'
Assert-Rule ([Math]::Abs($run.ShotCooldown(2) - 0.432) -lt 0.0001) 'Rate upgrade should shorten the delay by ten percent'
Assert-Rule ($run.ClaimParts() -eq 25 -and $run.ClaimParts() -eq 0) 'Parts should be claimed exactly once'

Assert-Rule ([SurvivalRunLoadout]::IsInUltimateRange(49) -and -not [SurvivalRunLoadout]::IsInUltimateRange(49.01)) 'Ultimate radius should be seven units'
Assert-Rule ([SurvivalRunLoadout]::UltimateDamage(78, $false) -eq 78 -and [SurvivalRunLoadout]::UltimateDamage(300, $true) -eq 160) 'Regular and heavy enemies should receive different damage'
$prism = [SurvivalWeapon]::Get(2)
Assert-Rule ($prism.RayCount -eq 7 -and $prism.RayAngle(0) -eq -12 -and $prism.RayAngle(3) -eq 0 -and $prism.RayAngle(6) -eq 12) 'Prism spread should cover 24 symmetric degrees'
$nextRun = [SurvivalRunLoadout]::new(2)
Assert-Rule ($nextRun.ActiveWeapon -eq 2 -and $nextRun.Level(2, $true) -eq 0 -and $nextRun.PartsEarned -eq 0) 'Equipment can carry over while run upgrades reset'
Write-Host 'PASS Survival Shooter loadout, upgrades, ultimate, and reward rules'
