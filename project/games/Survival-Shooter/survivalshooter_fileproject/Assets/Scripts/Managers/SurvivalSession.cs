using System;
using UnityEngine;

public sealed class SurvivalSession : MonoBehaviour
{
    public static SurvivalSession Instance { get; private set; }
    public static bool IsRunning { get { return Instance != null && Instance.running; } }
    public static bool CanSpawn { get { return Instance != null && Instance.running && !Instance.waitingForClear; } }
    public static float SpawnMultiplier { get { return SurvivalProgress.SpawnMultipliers[SurvivalProgress.SelectedMode]; } }
    public static float HealthMultiplier { get { return SurvivalProgress.HealthMultipliers[SurvivalProgress.SelectedMode]; } }
    public static float DamageMultiplier { get { return SurvivalProgress.DamageMultipliers[SurvivalProgress.SelectedMode]; } }
    public static float ScoreMultiplier { get { return SurvivalProgress.ScoreMultipliers[SurvivalProgress.SelectedMode]; } }

    public event Action<int> WaveChanged = delegate { };
    public event Action<bool, int, int> Finished = delegate { };
    public event Action LoadoutChanged = delegate { };

    public int CurrentWave { get; private set; }
    public SurvivalRunLoadout Loadout { get; private set; }
    public float waveDuration = 25f;
    float waveTimer;
    bool running;
    bool waitingForClear;
    bool finished;

    void Awake()
    {
        if (Instance != null && Instance != this) { Destroy(this); return; }
        Instance = this;
        CurrentWave = 1;
    }

    public void StartSession()
    {
        if (running || finished)
            return;
        CurrentWave = 1;
        waveTimer = 0f;
        waitingForClear = false;
        Loadout = new SurvivalRunLoadout(SurvivalProfile.StartingWeapon);
        running = true;
        WaveChanged(CurrentWave);
        LoadoutChanged();
    }

    public void RecordKill(bool fromUltimate)
    {
        if (!running)
            return;
        Loadout.RecordKill(fromUltimate);
        LoadoutChanged();
    }

    public void SwitchWeapon(int weapon)
    {
        if (running && Time.timeScale > 0f && Loadout.TrySwitch(weapon, SurvivalProfile.IsUnlocked(weapon)))
            LoadoutChanged();
    }

    public bool TryUpgrade(int weapon, bool damage)
    {
        if (!running || Time.timeScale != 0f || !Loadout.TryUpgrade(weapon, damage, SurvivalProfile.IsUnlocked(weapon)))
            return false;
        LoadoutChanged();
        return true;
    }

    public bool TryUseUltimate(bool hasTargets)
    {
        if (!running || Time.timeScale <= 0f || !Loadout.TryUseUltimate(hasTargets))
            return false;
        LoadoutChanged();
        return true;
    }

    void Update()
    {
        if (!running || Time.timeScale <= 0f) return;
        int limit = SurvivalProgress.WaveLimits[SurvivalProgress.SelectedMode];
        if (waitingForClear)
        {
            if (EnemyHealth.ActiveCount == 0) Complete(true);
            return;
        }
        waveTimer += Time.deltaTime;
        if (waveTimer < waveDuration) return;
        waveTimer = 0f;
        if (limit > 0 && CurrentWave >= limit)
        {
            waitingForClear = true;
            return;
        }
        CurrentWave++;
        WaveChanged(CurrentWave);
    }

    public void PlayerDied()
    {
        if (!running || finished) return;
        Complete(false);
    }

    void Complete(bool victory)
    {
        finished = true; running = false;
        int score = ScoreManager.score;
        SurvivalProfile.AddParts(Loadout.ClaimParts());
        SurvivalProgress.Finish(SurvivalProgress.SelectedMode, CurrentWave, score, victory);
        Finished(victory, CurrentWave, score);
    }

    void OnDestroy() { if (Instance == this) Instance = null; }
}
