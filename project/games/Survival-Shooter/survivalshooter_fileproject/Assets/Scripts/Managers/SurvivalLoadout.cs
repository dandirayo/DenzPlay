using System;

public sealed class SurvivalWeapon
{
    static readonly SurvivalWeapon[] Catalog =
    {
        new SurvivalWeapon("Pelontar Cahaya", 0, 20, 0.15f, 1, 0f, 0.065f, 2f, 1f),
        new SurvivalWeapon("Jarum Kilat", 12, 10, 0.085f, 1, 0f, 0.035f, 1.1f, 0.65f),
        new SurvivalWeapon("Penyebar Prisma", 25, 7, 0.48f, 7, 24f, 0.12f, 3.5f, 1.25f)
    };

    public static int Count { get { return Catalog.Length; } }
    public readonly string Name;
    public readonly int UnlockCost;
    public readonly int Damage;
    public readonly float Cooldown;
    public readonly int RayCount;
    public readonly float FlashDuration;
    public readonly float FlashIntensity;
    public readonly float TracerWidthScale;
    readonly float spread;

    SurvivalWeapon(string name, int cost, int damage, float cooldown, int rays, float spreadDegrees,
        float flashDuration, float flashIntensity, float tracerWidthScale)
    {
        Name = name;
        UnlockCost = cost;
        Damage = damage;
        Cooldown = cooldown;
        RayCount = rays;
        spread = spreadDegrees;
        FlashDuration = flashDuration;
        FlashIntensity = flashIntensity;
        TracerWidthScale = tracerWidthScale;
    }

    public static bool Contains(int index) { return index >= 0 && index < Count; }
    public static SurvivalWeapon Get(int index) { return Catalog[index]; }

    public float RayAngle(int index)
    {
        return RayCount == 1 ? 0f : spread * ((float)index / (RayCount - 1) - 0.5f);
    }
}

public sealed class SurvivalRunLoadout
{
    public const int MaxUpgradeLevel = 3;
    public const int MaxCharge = 100;
    public const float UltimateRadius = 7f;
    static readonly int[] UpgradeCosts = { 4, 7, 10 };
    readonly int[] damageLevels = new int[SurvivalWeapon.Count];
    readonly int[] speedLevels = new int[SurvivalWeapon.Count];
    bool claimed;

    public int ActiveWeapon { get; private set; }
    public int Energy { get; private set; }
    public int Charge { get; private set; }
    public int PartsEarned { get; private set; }

    public SurvivalRunLoadout(int startingWeapon)
    {
        ActiveWeapon = SurvivalWeapon.Contains(startingWeapon) ? startingWeapon : 0;
    }

    public static bool IsInUltimateRange(float distanceSquared)
    {
        return distanceSquared <= UltimateRadius * UltimateRadius;
    }

    public static int UltimateDamage(int remainingHealth, bool heavy)
    {
        return heavy ? 160 : remainingHealth;
    }

    public bool TrySwitch(int weapon, bool unlocked)
    {
        if (!unlocked || !SurvivalWeapon.Contains(weapon) || ActiveWeapon == weapon)
            return false;
        ActiveWeapon = weapon;
        return true;
    }

    public int Level(int weapon, bool damage) { return (damage ? damageLevels : speedLevels)[weapon]; }

    public int UpgradeCost(int weapon, bool damage)
    {
        int level = Level(weapon, damage);
        return level < MaxUpgradeLevel ? UpgradeCosts[level] : 0;
    }

    public bool TryUpgrade(int weapon, bool damage, bool unlocked)
    {
        if (!unlocked || !SurvivalWeapon.Contains(weapon))
            return false;
        int cost = UpgradeCost(weapon, damage);
        if (cost == 0 || Energy < cost)
            return false;
        Energy -= cost;
        (damage ? damageLevels : speedLevels)[weapon]++;
        return true;
    }

    public int ShotDamage(int weapon)
    {
        return (int)Math.Round(SurvivalWeapon.Get(weapon).Damage * (1d + 0.2d * damageLevels[weapon]),
            MidpointRounding.AwayFromZero);
    }

    public float ShotCooldown(int weapon)
    {
        return SurvivalWeapon.Get(weapon).Cooldown * (float)Math.Pow(0.9d, speedLevels[weapon]);
    }

    public void RecordKill(bool fromUltimate)
    {
        Energy++;
        PartsEarned++;
        if (!fromUltimate)
            Charge = Math.Min(MaxCharge, Charge + 10);
    }

    public bool TryUseUltimate(bool hasTargets)
    {
        if (!hasTargets || Charge < MaxCharge)
            return false;
        Charge = 0;
        return true;
    }

    public int ClaimParts()
    {
        if (claimed)
            return 0;
        claimed = true;
        return PartsEarned;
    }
}
