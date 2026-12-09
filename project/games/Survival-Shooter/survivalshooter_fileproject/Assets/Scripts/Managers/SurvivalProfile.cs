using UnityEngine;

public static class SurvivalProfile
{
    const string Prefix = "DenzGames.Survival.Loadout.";
    static readonly string[] EffectNames = { "Emas", "Sian", "Ungu", "Hijau" };
    static readonly Color[] EffectColors =
    {
        new Color(1f, 0.72f, 0.24f), new Color(0.23f, 0.87f, 1f),
        new Color(0.8f, 0.48f, 1f), new Color(0.44f, 0.95f, 0.49f)
    };

    public static int Parts { get { return Mathf.Max(0, PlayerPrefs.GetInt(Prefix + "Parts", 0)); } }

    public static int StartingWeapon
    {
        get
        {
            int selected = PlayerPrefs.GetInt(Prefix + "StartingWeapon", 0);
            return IsUnlocked(selected) ? selected : 0;
        }
    }

    public static bool StorySeen { get { return PlayerPrefs.GetInt(Prefix + "StorySeen", 0) == 1; } }
    public static int SkinIndex { get { return Mathf.Clamp(PlayerPrefs.GetInt(Prefix + "Skin", 0), 0, SurvivalCosmetics.SkinCount - 1); } }

    public static void MarkStorySeen()
    {
        PlayerPrefs.SetInt(Prefix + "StorySeen", 1);
        PlayerPrefs.Save();
    }

    public static void AddParts(int amount)
    {
        if (amount > 0)
            PlayerPrefs.SetInt(Prefix + "Parts", Parts + Mathf.Min(amount, int.MaxValue - Parts));
    }

    public static bool IsUnlocked(int weapon)
    {
        return SurvivalWeapon.Contains(weapon) &&
            (weapon == 0 || PlayerPrefs.GetInt(Prefix + "Unlocked." + weapon, 0) == 1);
    }

    public static bool TryUnlock(int weapon)
    {
        if (!SurvivalWeapon.Contains(weapon) || IsUnlocked(weapon))
            return false;
        int cost = SurvivalWeapon.Get(weapon).UnlockCost;
        if (Parts < cost)
            return false;
        PlayerPrefs.SetInt(Prefix + "Parts", Parts - cost);
        PlayerPrefs.SetInt(Prefix + "Unlocked." + weapon, 1);
        PlayerPrefs.Save();
        return true;
    }

    public static bool TryEquip(int weapon)
    {
        if (!IsUnlocked(weapon))
            return false;
        PlayerPrefs.SetInt(Prefix + "StartingWeapon", weapon);
        PlayerPrefs.Save();
        return true;
    }

    public static void SelectSkin(int index)
    {
        PlayerPrefs.SetInt(Prefix + "Skin", Mathf.Clamp(index, 0, SurvivalCosmetics.SkinCount - 1));
        PlayerPrefs.Save();
    }

    static int EffectIndex(int weapon)
    {
        return Mathf.Clamp(PlayerPrefs.GetInt(Prefix + "Color." + weapon, weapon), 0, EffectColors.Length - 1);
    }

    public static string WeaponColorName(int weapon) { return EffectNames[EffectIndex(weapon)]; }
    public static Color WeaponColor(int weapon) { return EffectColors[EffectIndex(weapon)]; }

    public static void CycleWeaponColor(int weapon)
    {
        if (!IsUnlocked(weapon))
            return;
        PlayerPrefs.SetInt(Prefix + "Color." + weapon, (EffectIndex(weapon) + 1) % EffectColors.Length);
        PlayerPrefs.Save();
    }
}
