using UnityEngine;

public static class RunnerSkin
{
    const string Key = "DenzGames.Runner.v2.Skin";
    public static readonly string[] Names = { "ASLI", "HIJAU", "BIRU", "UNGU" };
    public static readonly Color[] Colors = {
        Color.white,
        new Color(0.38f, 0.95f, 0.47f),
        new Color(0.35f, 0.73f, 1f),
        new Color(0.85f, 0.55f, 1f)
    };

    public static int Selected
    {
        get { return Mathf.Clamp(PlayerPrefs.GetInt(Key, 0), 0, Names.Length - 1); }
        set { PlayerPrefs.SetInt(Key, Mathf.Clamp(value, 0, Names.Length - 1)); PlayerPrefs.Save(); }
    }

    public static Color Apply(SpriteRenderer renderer)
    {
        Color color = Colors[Selected];
        if (renderer != null) renderer.color = color;
        return color;
    }
}

public static class RunnerGraphics
{
    static Sprite orb;

    public static Sprite Orb
    {
        get
        {
            if (orb != null) return orb;
            const int size = 32;
            Texture2D texture = new Texture2D(size, size, TextureFormat.RGBA32, false);
            texture.filterMode = FilterMode.Bilinear;
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float radius = Vector2.Distance(new Vector2(x, y), new Vector2(15.5f, 15.5f)) / 16f;
                    texture.SetPixel(x, y, new Color(1f, 1f, 1f, Mathf.Clamp01((1f - radius) * 5f)));
                }
            texture.Apply();
            orb = Sprite.Create(texture, new Rect(0f, 0f, size, size), new Vector2(0.5f, 0.5f), size);
            return orb;
        }
    }

    public static SpriteRenderer Part(string name, Transform parent, Vector3 position, Vector3 size, Color color, int order)
    {
        GameObject part = new GameObject(name, typeof(SpriteRenderer));
        part.transform.SetParent(parent, false);
        part.transform.localPosition = position;
        part.transform.localScale = size;
        SpriteRenderer renderer = part.GetComponent<SpriteRenderer>();
        renderer.sprite = Orb;
        renderer.color = color;
        renderer.sortingOrder = order;
        return renderer;
    }
}

public sealed class RunnerWorldContent : MonoBehaviour
{
    RunnerEnemyHazard enemy;
    CoinController coin;
    Transform star;
    float starPhase;

    public void Configure(int segment, float width, int route)
    {
        if (enemy == null) CreateContents();
        enemy.gameObject.SetActive(false);
        coin.gameObject.SetActive(false);
        star.gameObject.SetActive(false);

        if (segment < 3) return;
        int spacing = route == 0 ? 3 : 2;
        bool hasEnemy = segment % spacing == 0;
        float preferredX = 2f + (segment % 3) * 1.2f;
        float x;
        float top;
        if (!FindSafeGround(preferredX, width, out x, out top)) return;
        if (hasEnemy)
        {
            enemy.transform.localPosition = new Vector3(x, top + 0.73f, 0f);
            enemy.Configure((segment / spacing) % 2 == 0);
            enemy.gameObject.SetActive(true);
        }
        else
        {
            coin.transform.localPosition = new Vector3(x, top + 1.6f, 0f);
            coin.gameObject.SetActive(true);
        }
        star.localPosition = new Vector3(x, top + 3f, 0f);
        star.gameObject.SetActive(true);
        starPhase = segment * 0.8f;
    }

    bool FindSafeGround(float preferredX, float width, out float positionX, out float top)
    {
        for (float x = preferredX; x < width - 0.8f; x += 0.5f)
        {
            RaycastHit2D center = Physics2D.Raycast(new Vector2(transform.position.x + x, 2f), Vector2.down, 12f, 1 << 8);
            RaycastHit2D left = Physics2D.Raycast(new Vector2(transform.position.x + x - 0.55f, 2f), Vector2.down, 12f, 1 << 8);
            RaycastHit2D right = Physics2D.Raycast(new Vector2(transform.position.x + x + 0.55f, 2f), Vector2.down, 12f, 1 << 8);
            if (center && left && right && !center.collider.isTrigger)
            {
                positionX = x;
                top = center.point.y;
                return true;
            }
        }
        positionX = top = 0f;
        return false;
    }

    void CreateContents()
    {
        GameObject shadow = new GameObject("Bayangan", typeof(BoxCollider2D), typeof(RunnerEnemyHazard));
        shadow.transform.SetParent(transform, false);
        BoxCollider2D box = shadow.GetComponent<BoxCollider2D>();
        box.isTrigger = true;
        box.size = new Vector2(1f, 1.3f);
        enemy = shadow.GetComponent<RunnerEnemyHazard>();
        RunnerGraphics.Part("Tubuh bayangan", shadow.transform, Vector3.zero, new Vector3(1f, 1.3f, 1f), new Color(0.3f, 0.13f, 0.52f), 5);
        RunnerGraphics.Part("Mata kiri", shadow.transform, new Vector3(-0.19f, 0.15f, 0f), Vector3.one * 0.16f, Color.yellow, 6);
        RunnerGraphics.Part("Mata kanan", shadow.transform, new Vector3(0.19f, 0.15f, 0f), Vector3.one * 0.16f, Color.yellow, 6);

        GameObject shard = new GameObject("Pecahan cahaya", typeof(CircleCollider2D), typeof(CoinController));
        shard.transform.SetParent(transform, false);
        shard.GetComponent<CircleCollider2D>().isTrigger = true;
        shard.GetComponent<CircleCollider2D>().radius = 0.35f;
        coin = shard.GetComponent<CoinController>();
        RunnerGraphics.Part("Cahaya koin", shard.transform, Vector3.zero, Vector3.one * 0.55f, new Color(1f, 0.82f, 0.2f), 4);

        star = new GameObject("Ornamen bintang").transform;
        star.SetParent(transform, false);
        RunnerGraphics.Part("Cahaya", star, Vector3.zero, Vector3.one * 0.12f, new Color(0.92f, 0.84f, 1f, 0.8f), 2);
    }

    void Update()
    {
        if (star != null && star.gameObject.activeSelf)
            star.localScale = Vector3.one * (1f + 0.35f * Mathf.Sin(Time.time * 2f + starPhase));
    }
}

public sealed class RunnerEnemyHazard : MonoBehaviour
{
    bool patrol;
    Vector3 basePosition;

    public void Configure(bool moves)
    {
        patrol = moves;
        basePosition = transform.localPosition;
    }

    void Update()
    {
        transform.localPosition = basePosition + new Vector3(
            patrol ? Mathf.Sin(Time.time * 1.8f) * 0.28f : 0f,
            Mathf.Sin(Time.time * 3f) * 0.12f, 0f);
    }

    void OnTriggerEnter2D(Collider2D other)
    {
        CharacterMoveController player = other.GetComponent<CharacterMoveController>();
        if (player != null) player.HitObstacle();
    }
}

public sealed class RunnerRescueEffect : MonoBehaviour
{
    SpriteRenderer[] parts;
    Color[] colors;
    float age;

    public static void Show(Vector3 landing)
    {
        GameObject angel = new GameObject("Malaikat penjaga", typeof(RunnerRescueEffect));
        angel.transform.position = landing + Vector3.up * 1.2f;
        RunnerGraphics.Part("Sayap kiri", angel.transform, new Vector3(-0.55f, 0f, 0f), new Vector3(0.85f, 0.38f, 1f), new Color(0.75f, 0.9f, 1f), 10);
        RunnerGraphics.Part("Sayap kanan", angel.transform, new Vector3(0.55f, 0f, 0f), new Vector3(0.85f, 0.38f, 1f), new Color(0.75f, 0.9f, 1f), 10);
        RunnerGraphics.Part("Tubuh cahaya", angel.transform, Vector3.zero, new Vector3(0.42f, 0.8f, 1f), new Color(1f, 0.96f, 0.68f), 11);
        RunnerGraphics.Part("Lingkaran cahaya", angel.transform, new Vector3(0f, 0.62f, 0f), new Vector3(0.54f, 0.13f, 1f), Color.yellow, 12);
        angel.GetComponent<RunnerRescueEffect>().Initialize();
    }

    void Initialize()
    {
        parts = GetComponentsInChildren<SpriteRenderer>();
        colors = new Color[parts.Length];
        for (int i = 0; i < parts.Length; i++) colors[i] = parts[i].color;
    }

    void Update()
    {
        age += Time.deltaTime;
        transform.position += Vector3.up * (Time.deltaTime * 1.4f);
        for (int i = 0; i < parts.Length; i++)
        {
            Color color = colors[i];
            color.a = Mathf.Clamp01(1f - age / 1.1f);
            parts[i].color = color;
        }
        if (age >= 1.1f) Destroy(gameObject);
    }
}
