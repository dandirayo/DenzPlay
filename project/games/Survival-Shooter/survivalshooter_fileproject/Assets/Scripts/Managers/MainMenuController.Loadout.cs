using UnityEngine;
using UnityEngine.UI;

public partial class MainMenuController
{
    static readonly Color SelectedButtonColor = new Color(0.2f, 0.54f, 0.68f);
    static readonly Color DefaultButtonColor = new Color(0.12f, 0.42f, 0.58f);
    GameObject[] menuPanels;
    GameObject storyPanel;
    GameObject armoryPanel;
    GameObject characterPanel;
    GameObject pausePanel;
    GameObject upgradePanel;
    GameObject combatHud;
    Button storyContinue;
    Button storySkip;
    Button pauseFirst;
    Button armoryAction;
    Button armoryColor;
    Button damageUpgrade;
    Button speedUpgrade;
    Button[] armoryWeapons;
    Button[] upgradeWeapons;
    Button[] skinButtons;
    Text armoryDetails;
    Text upgradeDetails;
    Text previewCaption;
    Text combatLabel;
    Text ultimateLabel;
    RectTransform ultimateFill;
    PlayerHealth player;
    SurvivalCharacterPreview characterPreview;
    bool storyBeforePlay;
    int armoryWeapon;
    int upgradeWeapon;

    void BuildLoadoutMenus()
    {
        BuildStoryPanel();
        BuildArmoryPanel();
        BuildCharacterPanel();
        BuildPausePanel();
        BuildUpgradePanel();
        menuPanels = new[]
        {
            mainPanel, settingsPanel, modePanel, resultPanel, storyPanel, armoryPanel,
            characterPanel, pausePanel, upgradePanel
        };
        SetActivePanel(null);
    }

    void BuildStoryPanel()
    {
        storyPanel = CreatePanel("Story Panel", transform, new Vector2(680f, 510f));
        Transform card = storyPanel.transform;
        AddHeading("MISI KAMAR MINI", card, 186f);
        CreateText("Nara baru saja memperbaiki alat pembesar mainannya ketika sakelarnya macet. " +
            "Satu kilatan membuatnya mengecil. Dari sudut kamar, bayangan mainan mulai bergerak.\n\n" +
            "Alat itu perlu waktu untuk terisi ulang. Gunakan senjata rakitan Nara dan bertahan " +
            "sampai ia bisa kembali ke ukuran semula.", card, new Vector2(0f, 42f), new Vector2(570f, 200f),
            23, TextAnchor.MiddleLeft);
        storyContinue = CreateButton("LANJUT KE PILIH MODE", card, -109f, ContinueFromStory);
        storySkip = CreateButton("LEWATI", card, -179f, ContinueFromStory);
    }

    void BuildArmoryPanel()
    {
        armoryPanel = CreatePanel("Armory Panel", transform, new Vector2(720f, 565f));
        Transform card = armoryPanel.transform;
        AddHeading("GUDANG SENJATA", card, 223f);
        armoryWeapons = CreateWeaponTabs(card, 150f, SelectArmoryWeapon);
        armoryDetails = CreateText("", card, new Vector2(0f, 65f), new Vector2(630f, 95f), 22, TextAnchor.MiddleCenter);
        armoryAction = CreateButton("", card, -22f, BuyOrEquipWeapon);
        armoryColor = CreateButton("", card, -92f, delegate
        {
            SurvivalProfile.CycleWeaponColor(armoryWeapon);
            RefreshArmory();
        });
        CreateText("Dapatkan suku cadang saat menyelesaikan sesi.", card, new Vector2(0f, -158f),
            new Vector2(600f, 32f), 16, TextAnchor.MiddleCenter);
        CreateButton("KEMBALI", card, -224f, ShowMainMenu);
    }

    void BuildCharacterPanel()
    {
        characterPanel = CreatePanel("Character Panel", transform, new Vector2(680f, 640f));
        Transform card = characterPanel.transform;
        AddHeading("KARAKTER · NARA", card, 274f);
        GameObject view = CreateUiObject("Character Preview", card, typeof(RawImage), typeof(SurvivalCharacterPreview));
        RectTransform rect = view.GetComponent<RectTransform>();
        rect.anchorMin = rect.anchorMax = new Vector2(0.5f, 0.5f);
        rect.sizeDelta = new Vector2(384f, 320f);
        rect.anchoredPosition = new Vector2(0f, 70f);
        characterPreview = view.GetComponent<SurvivalCharacterPreview>();
        previewCaption = CreateText("", card, new Vector2(0f, -113f), new Vector2(560f, 36f), 17, TextAnchor.MiddleCenter);
        skinButtons = new Button[SurvivalCosmetics.SkinCount];
        for (int i = 0; i < skinButtons.Length; i++)
        {
            int skin = i;
            skinButtons[i] = CreateButton(SurvivalCosmetics.SkinName(i), card, -177f, delegate { SelectSkin(skin); },
                (i - 1) * 190f, 174f, 56f, 18);
        }
        CreateButton("KEMBALI", card, -255f, ShowMainMenu);
    }

    void BuildPausePanel()
    {
        pausePanel = CreatePanel("Pause Panel", transform, new Vector2(600f, 490f));
        Transform card = pausePanel.transform;
        AddHeading("DIJEDA", card, 180f);
        pauseFirst = CreateButton("LANJUTKAN", card, 100f, ResumeGame);
        CreateButton("UPGRADE SESI", card, 30f, ShowUpgrades);
        CreateButton("PENGATURAN", card, -40f, ShowSettings);
        CreateButton("KEMBALI KE MENU UTAMA", card, -110f, ReloadToMenu);
        CreateText("Kembali ke menu utama akan mengakhiri sesi.", card, new Vector2(0f, -174f),
            new Vector2(530f, 40f), 16, TextAnchor.MiddleCenter);
    }

    void BuildUpgradePanel()
    {
        upgradePanel = CreatePanel("Upgrade Panel", transform, new Vector2(720f, 565f));
        Transform card = upgradePanel.transform;
        AddHeading("UPGRADE SESI", card, 223f);
        upgradeWeapons = CreateWeaponTabs(card, 150f, delegate(int weapon)
        {
            upgradeWeapon = weapon;
            RefreshUpgrades();
        });
        upgradeDetails = CreateText("", card, new Vector2(0f, 65f), new Vector2(630f, 95f), 22, TextAnchor.MiddleCenter);
        damageUpgrade = CreateButton("", card, -22f, delegate { session.TryUpgrade(upgradeWeapon, true); });
        speedUpgrade = CreateButton("", card, -92f, delegate { session.TryUpgrade(upgradeWeapon, false); });
        CreateText("Upgrade dan energi dimulai ulang pada sesi berikutnya.", card, new Vector2(0f, -158f),
            new Vector2(600f, 32f), 16, TextAnchor.MiddleCenter);
        CreateButton("KEMBALI", card, -224f, ShowMainMenu);
    }

    void BuildCombatHud()
    {
        combatHud = CreatePanel("Combat Loadout HUD", transform, new Vector2(312f, 110f));
        RectTransform rect = combatHud.GetComponent<RectTransform>();
        rect.anchorMin = rect.anchorMax = Vector2.one;
        rect.anchoredPosition = new Vector2(-174f, -68f);
        combatHud.GetComponent<Image>().raycastTarget = false;
        Transform card = combatHud.transform;
        combatLabel = CreateText("", card, new Vector2(0f, 28f), new Vector2(285f, 39f), 17, TextAnchor.MiddleCenter);
        ultimateLabel = CreateText("", card, new Vector2(0f, -10f), new Vector2(288f, 28f), 16, TextAnchor.MiddleCenter);
        GameObject track = CreateUiObject("Ultimate Track", card, typeof(Image));
        RectTransform trackRect = track.GetComponent<RectTransform>();
        trackRect.sizeDelta = new Vector2(264f, 7f);
        trackRect.anchoredPosition = new Vector2(0f, -36f);
        track.GetComponent<Image>().color = new Color(0.16f, 0.25f, 0.32f);
        track.GetComponent<Image>().raycastTarget = false;
        GameObject fill = CreateUiObject("Ultimate Fill", track.transform, typeof(Image));
        ultimateFill = fill.GetComponent<RectTransform>();
        Stretch(ultimateFill);
        fill.GetComponent<Image>().color = new Color(0.31f, 0.89f, 0.97f);
        fill.GetComponent<Image>().raycastTarget = false;
        combatHud.SetActive(false);
    }

    void AddHeading(string title, Transform card, float y)
    {
        CreateText(title, card, new Vector2(0f, y), new Vector2(500f, 60f), 34, TextAnchor.MiddleCenter);
    }

    Button[] CreateWeaponTabs(Transform card, float y, System.Action<int> choose)
    {
        Button[] tabs = new Button[SurvivalWeapon.Count];
        for (int i = 0; i < tabs.Length; i++)
        {
            int weapon = i;
            tabs[i] = CreateButton("", card, y, delegate { choose(weapon); }, (i - 1) * 214f, 200f, 64f, 17);
        }
        return tabs;
    }

    void SetActivePanel(GameObject active)
    {
        foreach (GameObject panel in menuPanels)
            panel.SetActive(panel == active);
    }

    void PresentPanel(GameObject panel, Button focus)
    {
        SetActivePanel(panel);
        menuBackground.SetActive(true);
        SetGameplayHudVisible(false);
        Time.timeScale = 0f;
        Cursor.visible = true;
        Cursor.lockState = CursorLockMode.None;
        PlayerPrefs.Save();
        Select(focus);
    }

    void BeginAdventure()
    {
        if (SurvivalProfile.StorySeen)
            ShowModes();
        else
            OpenStory(true);
    }

    void ShowStory() { OpenStory(false); }

    void OpenStory(bool beforePlay)
    {
        storyBeforePlay = beforePlay;
        storyContinue.GetComponentInChildren<Text>().text = beforePlay ? "LANJUT KE PILIH MODE" : "KEMBALI";
        storySkip.gameObject.SetActive(beforePlay);
        PresentPanel(storyPanel, storyContinue);
    }

    void ContinueFromStory()
    {
        if (storyBeforePlay)
        {
            SurvivalProfile.MarkStorySeen();
            ShowModes();
        }
        else
            ShowMainMenu();
    }

    void ShowArmory()
    {
        armoryWeapon = SurvivalProfile.StartingWeapon;
        RefreshArmory();
        PresentPanel(armoryPanel, armoryWeapons[armoryWeapon]);
    }

    void SelectArmoryWeapon(int weapon)
    {
        armoryWeapon = weapon;
        RefreshArmory();
    }

    void BuyOrEquipWeapon()
    {
        if (SurvivalProfile.IsUnlocked(armoryWeapon))
            SurvivalProfile.TryEquip(armoryWeapon);
        else
            SurvivalProfile.TryUnlock(armoryWeapon);
        RefreshArmory();
        if (!armoryAction.interactable)
            Select(armoryWeapons[armoryWeapon]);
    }

    void RefreshArmory()
    {
        RefreshWeaponTabs(armoryWeapons, armoryWeapon, false);
        SurvivalWeapon weapon = SurvivalWeapon.Get(armoryWeapon);
        string damage = weapon.RayCount == 1 ? weapon.Damage.ToString() : weapon.Damage + " × " + weapon.RayCount;
        armoryDetails.text = "SUKU CADANG: " + SurvivalProfile.Parts + "\n" +
            damage + " DAMAGE   ·   JEDA " + weapon.Cooldown.ToString("0.###") + " dtk";

        bool unlocked = SurvivalProfile.IsUnlocked(armoryWeapon);
        bool equipped = SurvivalProfile.StartingWeapon == armoryWeapon;
        armoryAction.GetComponentInChildren<Text>().text = unlocked
            ? (equipped ? "TERPASANG SEBAGAI SENJATA AWAL" : "JADIKAN SENJATA AWAL")
            : "BUKA · " + weapon.UnlockCost + " SUKU CADANG";
        armoryAction.interactable = unlocked ? !equipped : SurvivalProfile.Parts >= weapon.UnlockCost;
        armoryColor.GetComponentInChildren<Text>().text = "WARNA EFEK: " + SurvivalProfile.WeaponColorName(armoryWeapon).ToUpperInvariant();
        armoryColor.GetComponent<Image>().color = Color.Lerp(DefaultButtonColor, SurvivalProfile.WeaponColor(armoryWeapon), 0.3f);
        armoryColor.interactable = unlocked;
    }

    void ShowCharacter()
    {
        int skin = SurvivalProfile.SkinIndex;
        PresentPanel(characterPanel, skinButtons[skin]);
        bool previewAvailable = characterPreview.Show(player, skin);
        previewCaption.text = previewAvailable ? "Seret untuk memutar karakter" : "Preview 3D tidak tersedia. Skin tetap bisa dipilih.";
        HighlightSkins(skin);
    }

    void SelectSkin(int skin)
    {
        SurvivalProfile.SelectSkin(skin);
        SurvivalCosmetics.ApplySkin(player, skin);
        characterPreview.ApplySkin(skin);
        HighlightSkins(skin);
    }

    void HighlightSkins(int skin)
    {
        for (int i = 0; i < skinButtons.Length; i++)
            skinButtons[i].GetComponent<Image>().color = i == skin ? SelectedButtonColor : DefaultButtonColor;
    }

    void ShowUpgrades()
    {
        if (session == null || !SurvivalSession.IsRunning)
            return;
        upgradeWeapon = session.Loadout.ActiveWeapon;
        RefreshUpgrades();
        PresentPanel(upgradePanel, upgradeWeapons[upgradeWeapon]);
    }

    void RefreshUpgrades()
    {
        SurvivalRunLoadout loadout = session.Loadout;
        RefreshWeaponTabs(upgradeWeapons, upgradeWeapon, true);
        SurvivalWeapon weapon = SurvivalWeapon.Get(upgradeWeapon);
        string damage = weapon.RayCount == 1 ? loadout.ShotDamage(upgradeWeapon).ToString()
            : loadout.ShotDamage(upgradeWeapon) + " × " + weapon.RayCount;
        upgradeDetails.text = "ENERGI: " + loadout.Energy + "\n" + damage + " DAMAGE   ·   JEDA " +
            loadout.ShotCooldown(upgradeWeapon).ToString("0.###") + " dtk";
        SetUpgradeButton(damageUpgrade, "DAMAGE", loadout, true);
        SetUpgradeButton(speedUpgrade, "LAJU TEMBAK", loadout, false);
    }

    void SetUpgradeButton(Button button, string title, SurvivalRunLoadout loadout, bool damage)
    {
        int level = loadout.Level(upgradeWeapon, damage);
        int cost = loadout.UpgradeCost(upgradeWeapon, damage);
        button.GetComponentInChildren<Text>().text = title + " " + level + "/3" +
            (cost == 0 ? " · MAKS" : " · " + cost + " ENERGI");
        button.interactable = cost > 0 && loadout.Energy >= cost;
    }

    void RefreshWeaponTabs(Button[] tabs, int selection, bool requireUnlock)
    {
        for (int i = 0; i < tabs.Length; i++)
        {
            bool unlocked = SurvivalProfile.IsUnlocked(i);
            tabs[i].interactable = unlocked || !requireUnlock;
            tabs[i].GetComponent<Image>().color = i == selection ? SelectedButtonColor : DefaultButtonColor;
            tabs[i].GetComponentInChildren<Text>().text = (i + 1) + " · " + SurvivalWeapon.Get(i).Name +
                (unlocked ? "" : "\nTERKUNCI");
        }
    }

    void OnLoadoutChanged()
    {
        SurvivalRunLoadout loadout = session.Loadout;
        combatLabel.text = (loadout.ActiveWeapon + 1) + " · " + SurvivalWeapon.Get(loadout.ActiveWeapon).Name +
            "\nENERGI " + loadout.Energy + "  |  1–3 GANTI SENJATA";
        ultimateLabel.text = loadout.Charge == SurvivalRunLoadout.MaxCharge
            ? "F · GELOMBANG BALIK SIAP"
            : "F · GELOMBANG BALIK " + loadout.Charge + "%";
        ultimateFill.anchorMax = new Vector2((float)loadout.Charge / SurvivalRunLoadout.MaxCharge, 1f);
        if (upgradePanel.activeSelf)
        {
            RefreshUpgrades();
            var selected = UnityEngine.EventSystems.EventSystem.current;
            if (selected != null && ((selected.currentSelectedGameObject == damageUpgrade.gameObject && !damageUpgrade.interactable)
                || (selected.currentSelectedGameObject == speedUpgrade.gameObject && !speedUpgrade.interactable)))
                Select(upgradeWeapons[upgradeWeapon]);
        }
    }
}
