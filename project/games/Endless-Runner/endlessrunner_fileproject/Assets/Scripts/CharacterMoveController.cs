using UnityEngine;
using System;

public class CharacterMoveController : MonoBehaviour
{
    public event Action<int> GameEnded = delegate { };
    public event Action<int> HealthChanged = delegate { };
    [Header("Movement")]
    public float moveAccel;
    public float maxSpeed;
#if DENZGAMES_RUNNER_STANDALONE
    // The 2018 player reads the original serialized fields by position.
    [NonSerialized]
#endif
    public float stopDecel = 14f;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public bool flipCharacterWithDirection = true;

    [Header("Difficulty Scaling")]
    [Tooltip("Kecepatan maksimum bertambah sebesar ini tiap 'difficultyScoreStep' poin skor.")]
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float speedIncreasePerStep = 0.5f;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public int difficultyScoreStep = 100;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float absoluteMaxSpeed = 20f;

    private Rigidbody2D rig;
    private Animator anim;
    private CharacterSoundController sound;
    private Collider2D body;

    [Header("Jump")]
    public float jumpAccel;
    // FITUR: double jump (set extraJumps = 0 untuk perilaku single-jump lama)
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public int extraJumps = 1;
    // EFISIENSI/UX: input buffer supaya klik sesaat sebelum mendarat tetap terhitung
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float jumpBufferTime = 0.12f;
    // UX: coyote time supaya lompat sesaat setelah lepas dari tepi tetap bisa
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float coyoteTime = 0.1f;

    private bool isJumping;
    private bool isOnGround;
    private int jumpsRemaining;
    private float jumpBufferTimer;
    private float coyoteTimer;

    private float lastPositionX;

    [Header("Ground Raycast")]
    public float groundRaycastDistance;
    public LayerMask groundLayerMask;

    [Header("Scoring")]
    public ScoreController score;
    public float scoringRatio;

    [Header("GameOver")]
    public GameObject gameOverScreen;
    public float fallPositionY;

    [Header("Camera")]
    public CameraMoveController gameCamera;

    [Header("Runner Abilities")]
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public int startingHealth = 3;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float hitProtectionSeconds = 1.4f;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float dashSeconds = 0.32f;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float dashCooldownSeconds = 3f;
#if DENZGAMES_RUNNER_STANDALONE
    [NonSerialized]
#endif
    public float dashSpeedMultiplier = 2.2f;

    public int Health { get; private set; }
    public float DashReadyFraction { get { return dashCooldownSeconds <= 0f ? 1f : 1f - Mathf.Clamp01(dashCooldown / dashCooldownSeconds); } }
    public bool IsDashing { get { return dashTimer > 0f; } }

    public void RefreshSkin()
    {
        skinColor = RunnerSkin.Apply(spriteRenderer);
    }

    private float hitProtection;
    private float dashTimer;
    private float dashCooldown;
    private Vector3 lastSafePosition;
    private SpriteRenderer spriteRenderer;
    private Color skinColor;


    private void Start()
    {
        rig = GetComponent<Rigidbody2D>();
        anim = GetComponent<Animator>();
        sound = GetComponent<CharacterSoundController>();
        spriteRenderer = GetComponent<SpriteRenderer>();
        skinColor = RunnerSkin.Apply(spriteRenderer);
        Health = Mathf.Max(1, startingHealth);
        lastSafePosition = transform.position;
        body = GetComponent<Collider2D>();
        if (flipCharacterWithDirection && spriteRenderer != null) spriteRenderer.flipX = false;

        lastPositionX = transform.position.x;
        jumpsRemaining = extraJumps;
        int route = RunnerProgress.SelectedRoute;
        baseMaxSpeedCache = Mathf.Max(4.25f, maxSpeed) * RunnerProgress.SpeedMultipliers[route];
        moveAccel *= RunnerProgress.DifficultyMultipliers[route];
        speedIncreasePerStep *= RunnerProgress.DifficultyMultipliers[route];
        currentMaxSpeed = baseMaxSpeedCache;

        // The existing Windows player only knows startup callbacks baked into its scene.
        // This serialized component starts the menu on every load, including retries.
        RunnerRuntimeUI.AttachTo(this);
    }


    private void Update()
    {
        // FITUR: game bisa di-pause lewat GameManager (Time.timeScale = 0),
        // input lompat diabaikan selagi pause supaya tidak "tertelan"
        if (GameManager.IsPaused || Time.timeScale <= 0f) return;

        hitProtection = Mathf.Max(0f, hitProtection - Time.deltaTime);
        dashTimer = Mathf.Max(0f, dashTimer - Time.deltaTime);
        dashCooldown = Mathf.Max(0f, dashCooldown - Time.deltaTime);
        if (dashCooldown <= 0f && (Input.GetKeyDown(KeyCode.LeftShift) ||
            Input.GetKeyDown(KeyCode.RightShift) || Input.GetKeyDown(KeyCode.JoystickButton2)))
        {
            dashTimer = dashSeconds;
            dashCooldown = dashCooldownSeconds;
        }
        if (spriteRenderer != null)
            spriteRenderer.color = hitProtection > 0f && Mathf.FloorToInt(Time.time * 12f) % 2 == 0
                ? new Color(skinColor.r, skinColor.g, skinColor.b, 0.45f) : skinColor;

        bool jumpPressed = Input.GetKeyDown(KeyCode.Space) || Input.GetKeyDown(KeyCode.JoystickButton0) ||
            (Input.GetMouseButtonDown(0) && (UnityEngine.EventSystems.EventSystem.current == null ||
             !UnityEngine.EventSystems.EventSystem.current.IsPointerOverGameObject()));

        if (jumpPressed)
        {
            jumpBufferTimer = jumpBufferTime; // simpan input, dieksekusi begitu boleh lompat
        }
        else if (jumpBufferTimer > 0f)
        {
            jumpBufferTimer -= Time.deltaTime;
        }

        if (isOnGround)
        {
            coyoteTimer = coyoteTime;
        }
        else if (coyoteTimer > 0f)
        {
            coyoteTimer -= Time.deltaTime;
        }

        if (jumpBufferTimer > 0f)
        {
            bool canGroundJump = isOnGround || coyoteTimer > 0f;
            bool canAirJump = !canGroundJump && jumpsRemaining > 0;

            if (canGroundJump)
            {
                DoJump();
                jumpsRemaining = extraJumps;
            }
            else if (canAirJump)
            {
                DoJump();
                jumpsRemaining--;
            }
        }

        anim.SetBool("isOnGround", isOnGround);
        anim.speed = IsDashing ? 1.6f : 1f;

        //calculate score
        int distancePassed = Mathf.FloorToInt(transform.position.x - lastPositionX);
        int scoreIncrement = Mathf.FloorToInt(distancePassed / scoringRatio);

        if(scoreIncrement > 0)
        {
            score.IncreaseCurrentScore(scoreIncrement);
            lastPositionX += distancePassed;
        }

        // FITUR: difficulty scaling - makin tinggi skor, makin cepat karakter
        // (baseMaxSpeedCache diisi sekali dari nilai Inspector di FixedUpdate pertama)
        if (baseMaxSpeedCache >= 0f)
        {
            float bonusSpeed = Mathf.Floor(score.GetCurrentScore() / difficultyScoreStep) * speedIncreasePerStep;
            currentMaxSpeed = Mathf.Min(absoluteMaxSpeed, baseMaxSpeedCache + bonusSpeed);
        }

        // FITUR: efek slow-down dari "Polisi Tidur" (speed bump)
        if (slowDownTimer > 0f)
        {
            slowDownTimer -= Time.deltaTime;
            if (slowDownTimer <= 0f) slowDownFactor = 1f;
        }

        //game over
        if (transform.position.y < fallPositionY) RescueFromFall();

    }

    private float baseMaxSpeedCache = -1f;
    private float currentMaxSpeed;

    // FITUR: dipakai obstacle "Polisi Tidur" (speed bump) - melambatkan
    // karakter sesaat, alternatif yang lebih ramah daripada instant game over
    private float slowDownTimer;
    private float slowDownFactor = 1f;

    public void ApplySlowDown(float duration, float speedFactor)
    {
        slowDownTimer = duration;
        slowDownFactor = speedFactor;
    }

    private void DoJump()

    {
        isJumping = true;
        jumpBufferTimer = 0f;
        coyoteTimer = 0f;
        sound.PlayJump();
    }

    private void FixedUpdate()
    {
        if (GameManager.IsPaused) return;
        RaycastHit2D hit = Physics2D.Raycast(transform.position, Vector2.down, groundRaycastDistance, groundLayerMask);
        float feetY = body != null ? body.bounds.min.y : transform.position.y - groundRaycastDistance;
        isOnGround = !isJumping && hit && rig.velocity.y <= 0.05f && feetY - hit.point.y <= 0.12f;
        if (isOnGround)
        {
            lastSafePosition = transform.position;
            jumpsRemaining = extraJumps;
        }
        // calculate velocity vector
        Vector2 velocityVector = rig.velocity;

        if(isJumping)
        {
            // Buang kecepatan jatuh dulu supaya lompatan di udara (double jump)
            // sama kuatnya dengan lompatan dari tanah.
            velocityVector.y = jumpAccel;
            isJumping = false;

        }
        float activeMaxSpeed = currentMaxSpeed * slowDownFactor * (IsDashing ? dashSpeedMultiplier : 1f);
        if (IsDashing)
        {
            velocityVector.x = activeMaxSpeed;
        }
        else
        {
            velocityVector.x = Mathf.MoveTowards(Mathf.Max(0f, velocityVector.x), activeMaxSpeed,
                (velocityVector.x > activeMaxSpeed ? stopDecel : moveAccel) * Time.fixedDeltaTime);
        }

        rig.velocity = velocityVector;
    }

    // FITUR: dipanggil ObstacleController saat karakter menabrak rintangan
    public void HitObstacle()
    {
        if (!enabled || IsDashing || hitProtection > 0f) return;
        LoseHealth();
    }

    private void LoseHealth()
    {
        Health = Mathf.Max(0, Health - 1);
        HealthChanged(Health);
        if (Health == 0) GameOver();
        else hitProtection = hitProtectionSeconds;
    }

    private void RescueFromFall()
    {
        LoseHealth();
        if (!enabled) return;

        // Cari tanah setelah jurang; posisi aman terakhir dipakai bila belum ada terrain di depan.
        Vector3 landing = lastSafePosition;
        TerrainGeneratorController generator = FindObjectOfType<TerrainGeneratorController>();
        if (generator != null) generator.EnsureTerrainThrough(transform.position.x + 24f);
        float feetOffset = body != null ? transform.position.y - body.bounds.min.y : 0.95f;
        bool foundGround = false;
        for (float offset = 1.5f; offset <= 22f; offset += 0.5f)
        {
            float x = transform.position.x + offset;
            RaycastHit2D ground = Physics2D.Raycast(new Vector2(x, 2f), Vector2.down, 12f, groundLayerMask);
            RaycastHit2D left = Physics2D.Raycast(new Vector2(x - 0.5f, 2f), Vector2.down, 12f, groundLayerMask);
            RaycastHit2D right = Physics2D.Raycast(new Vector2(x + 0.5f, 2f), Vector2.down, 12f, groundLayerMask);
            if (!ground || !left || !right || ground.collider.isTrigger) continue;
            landing = new Vector3(ground.point.x, ground.point.y + feetOffset + 0.15f, transform.position.z);
            foundGround = true;
            break;
        }
        if (!foundGround) landing += Vector3.up;
        RunnerRescueEffect.Show(landing);
        rig.position = landing;
        rig.velocity = new Vector2(Mathf.Max(2f, currentMaxSpeed), foundGround ? 0f : jumpAccel);
        isOnGround = false;
        isJumping = false;
        jumpsRemaining = extraJumps;
        jumpBufferTimer = 0f;
        coyoteTimer = 0f;
        lastPositionX = Mathf.Max(lastPositionX, landing.x);
    }

    private void GameOver()
    {
        //Set High Score
        score.FinishScoring();

        //stop camera movement
        gameCamera.enabled = false;

        //show
        if (gameOverScreen != null) gameOverScreen.SetActive(false);

        //disable
        this.enabled = false;
        int finalScore = Mathf.FloorToInt(score.GetCurrentScore());
        RunnerProgress.FinishRun(RunnerProgress.SelectedRoute, finalScore);
        GameEnded(finalScore);
    }

    private void OnDrawGizmos()
    {
        Debug.DrawLine(transform.position, transform.position + (Vector3.down * groundRaycastDistance), Color.white);
    }

}
