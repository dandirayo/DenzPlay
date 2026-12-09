using System;
using UnityEngine;
using UnityEngine.Events;
using UnityEngine.EventSystems;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

public sealed class RunnerRuntimeUI : MonoBehaviour
{
    const string AutoStartKey = "DenzGames.Runner.v2.AutoStart";
    static readonly Color PanelColor = new Color(0.035f, 0.08f, 0.16f, 0.94f);
    static readonly Color ButtonColor = new Color(0.92f, 0.32f, 0.28f, 1f);

    CharacterMoveController character;
    Font font;
    GameObject background;
    GameObject mainPanel;
    GameObject routesPanel;
    GameObject settingsPanel;
    GameObject pausePanel;
    GameObject resultPanel;
    GameObject storyPanel;
    GameObject skinPanel;
    GameObject hud;
    Image brightness;
    Text resultText;
    Text qualityText;
    Text resolutionText;
    Text fullscreenText;
    Text fpsText;
    Text healthText;
    Text dashText;
    Text scoreText;
    Text skinCaption;
    Image skinPreview;
    Button[] skinButtons;
    Button mainFirst;
    Button routeFirst;
    Button settingsFirst;
    Button storySkip;
    bool running;
    bool paused;
    bool storyBeforeRun;

    internal static void AttachTo(CharacterMoveController player)
    {
        if (player.GetComponent<RunnerRuntimeUI>() == null)
            player.gameObject.AddComponent<RunnerRuntimeUI>();
    }

    void Awake()
    {
        character = GetComponent<CharacterMoveController>();
        character.GameEnded += ShowResult;
        font = Resources.GetBuiltinResource<Font>("Arial.ttf");
        EnsureEventSystem();
        RunnerSettings.Apply(false);
        RunnerMusic.Create(transform);
        Build();
        GameObject oldScorePanel = GameObject.Find("Score Panel");
        if (oldScorePanel != null) oldScorePanel.SetActive(false);
        GameManager.SetPaused(true);
    }

    void Start()
    {
        int autoStart = PlayerPrefs.GetInt(AutoStartKey, 0);
        PlayerPrefs.SetInt(AutoStartKey, 0);
        if (autoStart == 1) BeginRun(); else ShowMain();
    }

    void Update()
    {
        if (running && !paused && hud.activeSelf) UpdateHud();
        if (!Input.GetKeyDown(KeyCode.Escape) && !Input.GetButtonDown("Cancel")) return;
        if (settingsPanel.activeSelf)
        {
            if (paused) ShowPause(); else ShowMain();
        }
        else if (routesPanel.activeSelf) ShowMain();
        else if (storyPanel.activeSelf || skinPanel.activeSelf) ShowMain();
        else if (running)
        {
            if (paused) Resume(); else ShowPause();
        }
    }

    void Build()
    {
        GameObject canvasObject = Obj("Runner UI", transform, typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
        Canvas canvas = canvasObject.GetComponent<Canvas>();
        canvas.renderMode = RenderMode.ScreenSpaceOverlay;
        canvas.sortingOrder = 220;
        CanvasScaler scaler = canvasObject.GetComponent<CanvasScaler>();
        scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
        scaler.referenceResolution = new Vector2(1280f, 720f);

        background = Obj("Background", canvasObject.transform, typeof(RawImage));
        Stretch(background.GetComponent<RectTransform>());
        RawImage backdrop = background.GetComponent<RawImage>();
        backdrop.texture = Resources.Load<Texture2D>("DenzGamesUI/RunnerMenuBackground");
        backdrop.color = backdrop.texture == null ? new Color(0.05f, 0.08f, 0.18f, 1f) : Color.white;
        for (int i = 0; i < 24; i++)
        {
            GameObject light = Obj("Bintang menu", background.transform, typeof(Image));
            RectTransform point = light.GetComponent<RectTransform>();
            point.anchorMin = point.anchorMax = new Vector2(0.5f, 0.5f);
            point.anchoredPosition = new Vector2((i * 137) % 1180 - 590, (i * 83) % 620 - 310);
            point.sizeDelta = Vector2.one * (10f + (i % 4) * 6f);
            Image glow = light.GetComponent<Image>();
            glow.sprite = RunnerGraphics.Orb;
            glow.color = i % 3 == 0 ? new Color(1f, 0.84f, 0.48f, 0.65f)
                : new Color(0.63f, 0.82f, 1f, 0.45f);
            glow.raycastTarget = false;
        }

        mainPanel = Panel("Menu Utama", canvasObject.transform, new Vector2(540f, 640f));
        TextAt("LARI CAHAYA", mainPanel.transform, 265f, 42);
        TextAt("Terus berlari dari bayangan. Malaikat menjaga langkahmu.", mainPanel.transform, 205f, 17);
        mainFirst = ButtonAt("MULAI", mainPanel.transform, 130f, BeginRun);
        ButtonAt("PILIH RUTE", mainPanel.transform, 65f, ShowRoutes);
        ButtonAt("SKIN KARAKTER", mainPanel.transform, 0f, ShowSkins);
        ButtonAt("CERITA", mainPanel.transform, -65f, delegate { ShowStory(false); });
        ButtonAt("PENGATURAN", mainPanel.transform, -130f, ShowSettings);
        ButtonAt("KELUAR", mainPanel.transform, -195f, Quit);
        TextAt("Lari otomatis  |  Space/A: lompat  |  Shift/X: dash  |  Esc: jeda", mainPanel.transform, -275f, 15);

        storyPanel = Panel("Cerita", canvasObject.transform, new Vector2(700f, 590f));
        TextAt("PENJAGA CAHAYA", storyPanel.transform, 235f, 36);
        Text story = TextAt("Suatu malam, bayangan membuka retakan di jalan. Seorang pelari " +
            "terus berlari, melewati jurang dan makhluk gelap tanpa bisa berhenti.\n\n" +
            "Malaikat penjaga cahaya berjanji mengangkatnya saat jatuh. " +
            "Namun cahayanya hanya cukup untuk tiga kesempatan. " +
            "Bertahanlah dan temukan jalan menuju fajar.", storyPanel.transform, 55f, 22);
        story.rectTransform.sizeDelta = new Vector2(590f, 255f);
        ButtonAt("LANJUT", storyPanel.transform, -125f, ContinueStory);
        storySkip = ButtonAt("LEWATI CERITA", storyPanel.transform, -190f, ContinueStory);
        ButtonAt("KEMBALI", storyPanel.transform, -255f, ShowMain);

        skinPanel = Panel("Skin Karakter", canvasObject.transform, new Vector2(620f, 590f));
        TextAt("PILIH WARNA", skinPanel.transform, 235f, 34);
        GameObject preview = Obj("Preview warna", skinPanel.transform, typeof(Image));
        RectTransform previewRect = preview.GetComponent<RectTransform>();
        previewRect.sizeDelta = new Vector2(70f, 70f);
        previewRect.anchoredPosition = new Vector2(0f, 155f);
        skinPreview = preview.GetComponent<Image>();
        skinCaption = TextAt("", skinPanel.transform, 95f, 18);
        skinButtons = new Button[RunnerSkin.Names.Length];
        for (int i = 0; i < skinButtons.Length; i++)
        {
            int selected = i;
            skinButtons[i] = ButtonAt(RunnerSkin.Names[i], skinPanel.transform, 25f - i * 65f,
                delegate { SelectSkin(selected); });
        }
        ButtonAt("KEMBALI", skinPanel.transform, -250f, ShowMain);

        routesPanel = Panel("Rute", canvasObject.transform, new Vector2(620f, 590f));
        TextAt("PILIH RUTE", routesPanel.transform, 230f, 34);
        for (int i = 0; i < RunnerProgress.RouteCount; i++)
        {
            int route = i;
            Button button = ButtonAt("", routesPanel.transform, 130f - i * 75f, delegate { SelectRoute(route); });
            if (i == 0) routeFirst = button;
        }
        ButtonAt("BUKA SEMUA", routesPanel.transform, -120f, delegate { RunnerProgress.UnlockAll(); RefreshRoutes(); });
        ButtonAt("RESET PROGRESS", routesPanel.transform, -185f, delegate { RunnerProgress.ResetProgress(); RefreshRoutes(); });
        ButtonAt("KEMBALI", routesPanel.transform, -250f, ShowMain);

        settingsPanel = Panel("Pengaturan", canvasObject.transform, new Vector2(720f, 690f));
        TextAt("PENGATURAN", settingsPanel.transform, 295f, 34);
        SliderAt("MASTER", settingsPanel.transform, 220f, RunnerSettings.Master, delegate(float v) { RunnerSettings.Master = v; });
        SliderAt("MUSIK", settingsPanel.transform, 165f, RunnerSettings.Music, delegate(float v) { RunnerSettings.Music = v; });
        SliderAt("EFEK", settingsPanel.transform, 110f, RunnerSettings.Sfx, delegate(float v) { RunnerSettings.Sfx = v; });
        SliderAt("BRIGHTNESS", settingsPanel.transform, 55f, RunnerSettings.Brightness, SetBrightness);
        settingsFirst = ButtonAt("", settingsPanel.transform, -20f, CycleQuality); qualityText = settingsFirst.GetComponentInChildren<Text>();
        Button b = ButtonAt("", settingsPanel.transform, -80f, CycleResolution); resolutionText = b.GetComponentInChildren<Text>();
        b = ButtonAt("", settingsPanel.transform, -140f, ToggleFullscreen); fullscreenText = b.GetComponentInChildren<Text>();
        b = ButtonAt("", settingsPanel.transform, -200f, CycleFps); fpsText = b.GetComponentInChildren<Text>();
        ButtonAt("RESET DEFAULT", settingsPanel.transform, -260f, ResetSettings);
        ButtonAt("KEMBALI", settingsPanel.transform, -320f, delegate { if (paused) ShowPause(); else ShowMain(); });

        pausePanel = Panel("Jeda", canvasObject.transform, new Vector2(480f, 420f));
        TextAt("PERMAINAN DIJEDA", pausePanel.transform, 150f, 32);
        ButtonAt("LANJUTKAN", pausePanel.transform, 60f, Resume);
        ButtonAt("ULANGI", pausePanel.transform, -5f, Restart);
        ButtonAt("PENGATURAN", pausePanel.transform, -70f, ShowSettings);
        ButtonAt("MENU UTAMA", pausePanel.transform, -135f, ReloadMenu);

        resultPanel = Panel("Hasil", canvasObject.transform, new Vector2(520f, 450f));
        TextAt("LARI SELESAI", resultPanel.transform, 155f, 36);
        resultText = TextAt("", resultPanel.transform, 80f, 22);
        ButtonAt("COBA LAGI", resultPanel.transform, -20f, Restart);
        ButtonAt("PILIH RUTE", resultPanel.transform, -85f, ReloadMenu);
        ButtonAt("MENU UTAMA", resultPanel.transform, -150f, ReloadMenu);

        hud = Obj("HUD lari", canvasObject.transform);
        Stretch(hud.GetComponent<RectTransform>());
        GameObject hudStrip = Obj("Latar HUD", hud.transform, typeof(Image));
        RectTransform stripRect = hudStrip.GetComponent<RectTransform>();
        stripRect.anchorMin = new Vector2(0f, 1f);
        stripRect.anchorMax = new Vector2(1f, 1f);
        stripRect.pivot = new Vector2(0.5f, 1f);
        stripRect.sizeDelta = new Vector2(0f, 78f);
        Image stripImage = hudStrip.GetComponent<Image>();
        stripImage.color = PanelColor;
        stripImage.raycastTarget = false;
        healthText = TextAt("NYAWA 3 / 3", hud.transform, 0f, 25);
        healthText.rectTransform.anchorMin = healthText.rectTransform.anchorMax = new Vector2(0f, 1f);
        healthText.rectTransform.anchoredPosition = new Vector2(130f, -42f);
        healthText.rectTransform.sizeDelta = new Vector2(230f, 55f);
        healthText.alignment = TextAnchor.MiddleLeft;
        scoreText = TextAt("SKOR 0", hud.transform, 0f, 23);
        scoreText.rectTransform.anchorMin = scoreText.rectTransform.anchorMax = new Vector2(0.5f, 1f);
        scoreText.rectTransform.anchoredPosition = new Vector2(0f, -42f);
        scoreText.rectTransform.sizeDelta = new Vector2(310f, 55f);
        dashText = TextAt("DASH SIAP", hud.transform, 0f, 22);
        dashText.rectTransform.anchorMin = dashText.rectTransform.anchorMax = new Vector2(1f, 1f);
        dashText.rectTransform.anchoredPosition = new Vector2(-230f, -42f);
        dashText.rectTransform.sizeDelta = new Vector2(190f, 55f);
        dashText.alignment = TextAnchor.MiddleRight;
        Button pauseButton = ButtonAt("JEDA", hud.transform, 0f, ShowPause);
        RectTransform pauseRect = pauseButton.GetComponent<RectTransform>();
        pauseRect.anchorMin = pauseRect.anchorMax = new Vector2(1f, 1f);
        pauseRect.anchoredPosition = new Vector2(-65f, -42f);
        pauseRect.sizeDelta = new Vector2(105f, 45f);

        GameObject overlay = Obj("Brightness", canvasObject.transform, typeof(Image));
        Stretch(overlay.GetComponent<RectTransform>());
        brightness = overlay.GetComponent<Image>();
        brightness.raycastTarget = false;
        overlay.transform.SetAsLastSibling();
        SetBrightness(RunnerSettings.Brightness);
        HidePanels();
        RefreshSettings();
    }

    void ShowMain()
    {
        running = false; paused = false; Time.timeScale = 0f;
        HidePanels(); background.SetActive(true); mainPanel.SetActive(true); Select(mainFirst);
    }

    void BeginRun()
    {
        if (RunnerProgress.StorySeen) StartRun(); else ShowStory(true);
    }

    void ShowStory(bool beforeRun)
    {
        storyBeforeRun = beforeRun;
        storySkip.gameObject.SetActive(beforeRun);
        HidePanels(); background.SetActive(true); storyPanel.SetActive(true);
        Select(storyPanel.GetComponentInChildren<Button>());
    }

    void ContinueStory()
    {
        if (storyBeforeRun)
        {
            RunnerProgress.StorySeen = true;
            StartRun();
        }
        else ShowMain();
    }

    void ShowSkins()
    {
        HidePanels(); background.SetActive(true); skinPanel.SetActive(true); RefreshSkins();
        Select(skinButtons[RunnerSkin.Selected]);
    }

    void SelectSkin(int index)
    {
        RunnerSkin.Selected = index;
        character.RefreshSkin();
        RefreshSkins();
    }

    void RefreshSkins()
    {
        int selected = RunnerSkin.Selected;
        skinPreview.color = RunnerSkin.Colors[selected];
        skinCaption.text = "SKIN " + RunnerSkin.Names[selected] + " TERPASANG";
        for (int i = 0; i < skinButtons.Length; i++)
            skinButtons[i].GetComponent<Image>().color = i == selected
                ? new Color(0.25f, 0.67f, 0.77f) : ButtonColor;
    }

    void ShowRoutes()
    {
        HidePanels(); background.SetActive(true); routesPanel.SetActive(true); RefreshRoutes(); Select(routeFirst);
    }

    void ShowSettings()
    {
        HidePanels(); background.SetActive(true); settingsPanel.SetActive(true); RefreshSettings(); Select(settingsFirst);
    }

    void ShowPause()
    {
        paused = true; GameManager.SetPaused(true); HidePanels(); pausePanel.SetActive(true);
        Select(pausePanel.GetComponentInChildren<Button>());
    }

    void StartRun()
    {
        running = true; paused = false; HidePanels(); hud.SetActive(true); GameManager.SetPaused(false);
        EventSystem.current.SetSelectedGameObject(null);
    }

    void Resume() { running = true; paused = false; HidePanels(); hud.SetActive(true); GameManager.SetPaused(false); }

    void UpdateHud()
    {
        healthText.text = "NYAWA " + character.Health + " / " + Mathf.Max(1, character.startingHealth);
        scoreText.text = "SKOR " + Mathf.FloorToInt(character.score.GetCurrentScore()) +
            "  |  REKOR " + RunnerProgress.BestScore(RunnerProgress.SelectedRoute);
        dashText.text = character.IsDashing ? "DASH!" : character.DashReadyFraction >= 1f
            ? "DASH SIAP" : "DASH " + Mathf.CeilToInt(character.dashCooldownSeconds * (1f - character.DashReadyFraction)) + " dtk";
    }

    void ShowResult(int score)
    {
        running = false; paused = false; Time.timeScale = 0f; HidePanels(); background.SetActive(true); resultPanel.SetActive(true);
        resultText.text = RunnerProgress.RouteNames[RunnerProgress.SelectedRoute].ToUpperInvariant() + "\nSKOR " + score + "  |  REKOR " + RunnerProgress.BestScore(RunnerProgress.SelectedRoute) + "\nKOIN TOTAL " + RunnerProgress.TotalCoins;
        Select(resultPanel.GetComponentInChildren<Button>());
    }

    void SelectRoute(int route)
    {
        if (!RunnerProgress.IsUnlocked(route)) return;
        RunnerProgress.SelectedRoute = route;
        ReloadAndStart();
    }

    void RefreshRoutes()
    {
        Button[] buttons = routesPanel.GetComponentsInChildren<Button>(true);
        for (int i = 0; i < RunnerProgress.RouteCount; i++)
        {
            bool unlocked = RunnerProgress.IsUnlocked(i);
            buttons[i].interactable = unlocked;
            int target = i == 0 ? 500 : i == 1 ? 1500 : 0;
            buttons[i].GetComponentInChildren<Text>().text = unlocked
                ? RunnerProgress.RouteNames[i].ToUpperInvariant() + "   REKOR " + RunnerProgress.BestScore(i)
                : "TERKUNCI — CAPAI " + target + " POIN";
        }
    }

    void CycleQuality() { if (QualitySettings.names.Length > 0) RunnerSettings.Quality = (RunnerSettings.Quality + 1) % QualitySettings.names.Length; RefreshSettings(); }
    void ToggleFullscreen() { RunnerSettings.Fullscreen = !RunnerSettings.Fullscreen; RefreshSettings(); }
    void CycleFps() { RunnerSettings.FrameRateMode = (RunnerSettings.FrameRateMode + 1) % 4; RefreshSettings(); }
    void CycleResolution()
    {
        Resolution[] list = Screen.resolutions;
        if (list.Length == 0) return;
        int current = 0;
        for (int i = 0; i < list.Length; i++) if (list[i].width == RunnerSettings.Width && list[i].height == RunnerSettings.Height) current = i;
        Resolution next = list[(current + 1) % list.Length]; RunnerSettings.Width = next.width; RunnerSettings.Height = next.height; RunnerSettings.Apply(true); RefreshSettings();
    }
    void ResetSettings() { RunnerSettings.Reset(); SetBrightness(RunnerSettings.Brightness); RefreshSettings(); }
    void SetBrightness(float value) { RunnerSettings.Brightness = value; float n = Mathf.InverseLerp(0.35f, 1f, value); if (brightness != null) brightness.color = new Color(0f, 0f, 0f, Mathf.Lerp(0.65f, 0f, n)); }

    void RefreshSettings()
    {
        if (qualityText != null) qualityText.text = QualitySettings.names.Length == 0 ? "GRAFIK" : "GRAFIK: " + QualitySettings.names[RunnerSettings.Quality].ToUpperInvariant();
        if (resolutionText != null) resolutionText.text = "RESOLUSI: " + RunnerSettings.Width + " × " + RunnerSettings.Height;
        if (fullscreenText != null) fullscreenText.text = "FULLSCREEN: " + (RunnerSettings.Fullscreen ? "ON" : "OFF");
        if (fpsText != null) fpsText.text = "TARGET FPS: " + RunnerSettings.FpsLabel;
    }

    void Restart() { ReloadAndStart(); }
    void ReloadMenu() { Time.timeScale = 1f; SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex); }
    void ReloadAndStart() { PlayerPrefs.SetInt(AutoStartKey, 1); PlayerPrefs.Save(); Time.timeScale = 1f; SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex); }
    void Quit() { Application.Quit(); }

    void HidePanels() { background.SetActive(false); mainPanel.SetActive(false); routesPanel.SetActive(false); settingsPanel.SetActive(false); pausePanel.SetActive(false); resultPanel.SetActive(false); storyPanel.SetActive(false); skinPanel.SetActive(false); hud.SetActive(false); }

    GameObject Panel(string name, Transform parent, Vector2 size)
    {
        GameObject obj = Obj(name, parent, typeof(Image)); RectTransform r = obj.GetComponent<RectTransform>(); r.anchorMin = r.anchorMax = new Vector2(0.5f, 0.5f); r.sizeDelta = size; obj.GetComponent<Image>().color = PanelColor; return obj;
    }
    Button ButtonAt(string label, Transform parent, float y, UnityAction action)
    {
        GameObject obj = Obj(label + " Button", parent, typeof(Image), typeof(Button)); RectTransform r = obj.GetComponent<RectTransform>(); r.anchorMin = r.anchorMax = new Vector2(0.5f, 0.5f); r.sizeDelta = new Vector2(430f, 50f); r.anchoredPosition = new Vector2(0f, y); Image image = obj.GetComponent<Image>(); image.color = ButtonColor; Button b = obj.GetComponent<Button>(); b.targetGraphic = image; b.onClick.AddListener(action); TextAt(label, obj.transform, 0f, 19); return b;
    }
    void SliderAt(string label, Transform parent, float y, float value, UnityAction<float> action)
    {
        Text text = TextAt(label, parent, y, 17); text.rectTransform.anchoredPosition = new Vector2(-220f, y); text.rectTransform.sizeDelta = new Vector2(160f, 40f);
        GameObject obj = Obj(label + " Slider", parent, typeof(Slider)); RectTransform r = obj.GetComponent<RectTransform>(); r.anchorMin = r.anchorMax = new Vector2(0.5f, 0.5f); r.sizeDelta = new Vector2(360f, 34f); r.anchoredPosition = new Vector2(90f, y);
        GameObject bg = Obj("Background", obj.transform, typeof(Image)); Stretch(bg.GetComponent<RectTransform>()); bg.GetComponent<Image>().color = new Color(0.02f, 0.04f, 0.08f, 1f);
        GameObject fill = Obj("Fill", obj.transform, typeof(Image)); Stretch(fill.GetComponent<RectTransform>()); fill.GetComponent<Image>().color = new Color(1f, 0.45f, 0.3f, 1f);
        GameObject handle = Obj("Handle", obj.transform, typeof(Image)); handle.GetComponent<RectTransform>().sizeDelta = new Vector2(24f, 38f); handle.GetComponent<Image>().color = Color.white;
        Slider slider = obj.GetComponent<Slider>(); slider.minValue = label == "BRIGHTNESS" ? 0.35f : 0f; slider.maxValue = 1f; slider.fillRect = fill.GetComponent<RectTransform>(); slider.handleRect = handle.GetComponent<RectTransform>(); slider.targetGraphic = handle.GetComponent<Image>(); slider.value = value; slider.onValueChanged.AddListener(action);
    }
    Text TextAt(string value, Transform parent, float y, int size)
    {
        GameObject obj = Obj(value + " Text", parent, typeof(Text)); RectTransform r = obj.GetComponent<RectTransform>(); r.anchorMin = r.anchorMax = new Vector2(0.5f, 0.5f); r.sizeDelta = new Vector2(500f, 55f); r.anchoredPosition = new Vector2(0f, y); Text t = obj.GetComponent<Text>(); t.font = font; t.text = value; t.fontSize = size; t.alignment = TextAnchor.MiddleCenter; t.color = Color.white; t.resizeTextForBestFit = true; t.resizeTextMinSize = 12; t.resizeTextMaxSize = size; t.raycastTarget = false; return t;
    }
    static GameObject Obj(string name, Transform parent, params Type[] components) { Type[] all = new Type[components.Length + 1]; all[0] = typeof(RectTransform); for (int i = 0; i < components.Length; i++) all[i + 1] = components[i]; GameObject obj = new GameObject(name, all); obj.transform.SetParent(parent, false); return obj; }
    static void Stretch(RectTransform r) { r.anchorMin = Vector2.zero; r.anchorMax = Vector2.one; r.offsetMin = r.offsetMax = Vector2.zero; }
    static void EnsureEventSystem() { if (FindObjectOfType<EventSystem>() == null) new GameObject("EventSystem", typeof(EventSystem), typeof(StandaloneInputModule)); }
    static void Select(Selectable selectable) { if (EventSystem.current == null || selectable == null) return; EventSystem.current.SetSelectedGameObject(null); EventSystem.current.SetSelectedGameObject(selectable.gameObject); }
    void OnDestroy() { if (character != null) character.GameEnded -= ShowResult; Time.timeScale = 1f; }
}
