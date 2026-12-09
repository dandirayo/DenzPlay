using UnityEngine;

public class PlayerShooting : MonoBehaviour
{
    // Retain serialized fields from the existing standalone scene.
    public int damagePerShot = 20;
    public float timeBetweenBullets = 0.15f;
    public float range = 100f;

    const int PulseSegments = 48;
    float cooldownRemaining;
    float shotEffectRemaining;
    float shotEffectDuration;
    float shotIntensity;
    float pulseRemaining;
    Vector3 pulseCenter;
    int shootableMask;
    ParticleSystem gunParticles;
    LineRenderer gunLine;
    LineRenderer[] tracers;
    LineRenderer pulse;
    Material tracerMaterial;
    AudioSource gunAudio;
    Light gunLight;

    void Awake()
    {
        shootableMask = LayerMask.GetMask("Shootable");
        if (shootableMask == 0)
        {
            // Layer "Shootable" belum ada -> tembak apa saja yang punya collider
            shootableMask = Physics.DefaultRaycastLayers;
        }

        gunParticles = GetComponent<ParticleSystem>();
        gunAudio = GetComponent<AudioSource>();
        gunLight = GetComponent<Light>();

        if (gunLight == null)
        {
            gunLight = gameObject.AddComponent<Light>();
            gunLight.type = LightType.Point;
            gunLight.color = new Color(1f, 0.75f, 0.25f);
            gunLight.range = 3f;
            gunLight.intensity = 2f;
        }

        gunLine = GetComponent<LineRenderer>();
        if (gunLine == null)
        {
            gunLine = gameObject.AddComponent<LineRenderer>();
        }
        if (gunLine.sharedMaterial == null)
        {
            Shader shader = Shader.Find("Sprites/Default");
            if (shader != null)
            {
                tracerMaterial = new Material(shader);
                gunLine.sharedMaterial = tracerMaterial;
            }
        }
        tracers = new LineRenderer[SurvivalWeapon.Get(SurvivalWeapon.Count - 1).RayCount];
        tracers[0] = gunLine;
        gunLine.positionCount = 2;
        gunLine.useWorldSpace = true;

        DisableEffects();
    }

    void Update()
    {
        SurvivalSession session = SurvivalSession.Instance;
        if (!SurvivalSession.IsRunning || Time.timeScale <= 0f)
        {
            DisableEffects();
            return;
        }

        if (Input.GetKeyDown(KeyCode.Alpha1)) session.SwitchWeapon(0);
        if (Input.GetKeyDown(KeyCode.Alpha2)) session.SwitchWeapon(1);
        if (Input.GetKeyDown(KeyCode.Alpha3)) session.SwitchWeapon(2);
        if (Input.GetKeyDown(KeyCode.F) && session.Loadout.Charge == SurvivalRunLoadout.MaxCharge)
            ActivateUltimate(session);

        cooldownRemaining = Mathf.Max(0f, cooldownRemaining - Time.deltaTime);
        UpdateEffects();
        if (cooldownRemaining <= 0f && IsFirePressed())
            Shoot(session.Loadout);
    }

    static bool IsFirePressed()
    {
#if DENZGAMES_SURVIVAL_STANDALONE
        // The shipped player's Input Manager only contains Fire1.
        return Input.GetButton("Fire1");
#else
        return Input.GetButton("Fire1") || Input.GetButton("FireGamepad");
#endif
    }

    public void DisableEffects()
    {
        HideTracers();
        if (pulse != null)
            pulse.enabled = false;
        pulseRemaining = 0f;
    }

    void HideTracers()
    {
        if (tracers != null)
            foreach (LineRenderer tracer in tracers)
                if (tracer != null)
                    tracer.enabled = false;
        if (gunLight != null)
            gunLight.enabled = false;
        shotEffectRemaining = 0f;
    }

    LineRenderer CreateLine(string name, int pointCount)
    {
        GameObject lineObject = new GameObject(name, typeof(LineRenderer));
        lineObject.transform.SetParent(transform, false);
        LineRenderer line = lineObject.GetComponent<LineRenderer>();
        line.useWorldSpace = true;
        line.sharedMaterial = gunLine.sharedMaterial;
        line.positionCount = pointCount;
        return line;
    }

    void Shoot(SurvivalRunLoadout loadout)
    {
        int weaponIndex = loadout.ActiveWeapon;
        SurvivalWeapon weapon = SurvivalWeapon.Get(weaponIndex);
        Color color = SurvivalProfile.WeaponColor(weaponIndex);
        cooldownRemaining = loadout.ShotCooldown(weaponIndex);
        int damage = loadout.ShotDamage(weaponIndex);
        HideTracers();
        shotEffectDuration = Mathf.Min(weapon.FlashDuration, cooldownRemaining * 0.8f);
        shotEffectRemaining = shotEffectDuration;
        shotIntensity = weapon.FlashIntensity;

        if (gunAudio != null && gunAudio.clip != null)
        {
            gunAudio.pitch = weaponIndex == 1 ? 1.2f : weaponIndex == 2 ? 0.8f : 1f;
            gunAudio.Play();
        }
        if (gunLight != null)
        {
            gunLight.color = color;
            gunLight.intensity = shotIntensity;
            gunLight.enabled = true;
        }
        if (gunParticles != null)
        {
            ParticleSystem.MainModule particles = gunParticles.main;
            particles.startColor = new ParticleSystem.MinMaxGradient(color);
            gunParticles.Stop();
            gunParticles.Play();
        }

        for (int i = 0; i < weapon.RayCount; i++)
        {
            if (tracers[i] == null)
                tracers[i] = CreateLine("Survival tracer", 2);
            LineRenderer tracer = tracers[i];
            tracer.startWidth = 0.045f * weapon.TracerWidthScale;
            tracer.endWidth = 0.015f * weapon.TracerWidthScale;
            tracer.startColor = color;
            tracer.endColor = new Color(color.r, color.g, color.b, 0.2f);
            tracer.SetPosition(0, transform.position);
            Vector3 direction = Quaternion.AngleAxis(weapon.RayAngle(i), Vector3.up) * transform.forward;
            tracer.SetPosition(1, Trace(direction, damage));
            tracer.enabled = true;
        }
    }

    Vector3 Trace(Vector3 direction, int damage)
    {
        Ray shootRay = new Ray(transform.position, direction);
        RaycastHit shootHit;
        int mask = shootableMask == 0 ? Physics.DefaultRaycastLayers : shootableMask;

        if (Physics.Raycast(shootRay, out shootHit, range, mask, QueryTriggerInteraction.Ignore))
        {
            EnemyHealth enemyHealth = shootHit.collider.GetComponentInParent<EnemyHealth>();
            if (enemyHealth != null)
                enemyHealth.TakeDamage(damage, shootHit.point);
            return shootHit.point;
        }
        return shootRay.origin + shootRay.direction * range;
    }

    void ActivateUltimate(SurvivalSession session)
    {
        PlayerHealth owner = GetComponentInParent<PlayerHealth>();
        if (owner == null || owner.IsDead)
            return;
        Vector3 center = owner.transform.position;
        EnemyHealth[] enemies = FindObjectsOfType<EnemyHealth>();
        bool hasTargets = System.Array.Exists(enemies, enemy => IsUltimateTarget(enemy, center));
        if (!session.TryUseUltimate(hasTargets))
            return;
        foreach (EnemyHealth enemy in enemies)
            if (IsUltimateTarget(enemy, center))
                enemy.TakeUltimateDamage();

        pulseCenter = center + Vector3.up * 0.12f;
        pulseRemaining = 0.36f;
        if (pulse == null)
        {
            pulse = CreateLine("Gelombang Balik", PulseSegments);
            pulse.loop = true;
            pulse.startWidth = pulse.endWidth = 0.15f;
        }
        UpdatePulse(0f);
    }

    static bool IsUltimateTarget(EnemyHealth enemy, Vector3 center)
    {
        return enemy != null && enemy.IsAlive &&
            SurvivalRunLoadout.IsInUltimateRange((enemy.transform.position - center).sqrMagnitude);
    }

    void UpdateEffects()
    {
        if (shotEffectRemaining > 0f)
        {
            shotEffectRemaining -= Time.deltaTime;
            if (shotEffectRemaining <= 0f)
                HideTracers();
            else if (gunLight != null)
                gunLight.intensity = shotIntensity * (shotEffectRemaining / shotEffectDuration);
        }
        if (pulseRemaining > 0f)
            UpdatePulse(Time.deltaTime);
    }

    void UpdatePulse(float elapsed)
    {
        pulseRemaining = Mathf.Max(0f, pulseRemaining - elapsed);
        float remaining = pulseRemaining / 0.36f;
        float radius = Mathf.Lerp(0.35f, SurvivalRunLoadout.UltimateRadius, 1f - remaining);
        pulse.enabled = pulseRemaining > 0f;
        Color color = new Color(0.27f, 0.95f, 1f, remaining);
        pulse.startColor = pulse.endColor = color;
        for (int i = 0; i < PulseSegments; i++)
        {
            float angle = i * (2f * Mathf.PI / PulseSegments);
            pulse.SetPosition(i, pulseCenter + new Vector3(Mathf.Cos(angle), 0f, Mathf.Sin(angle)) * radius);
        }
    }

    void OnDisable()
    {
        DisableEffects();
    }

    void OnDestroy()
    {
        if (tracerMaterial != null)
            Destroy(tracerMaterial);
    }
}
