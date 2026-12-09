using UnityEngine;

public sealed class RunnerMusic : MonoBehaviour
{
    static AudioClip loop;
    AudioSource source;

    public static void Create(Transform parent)
    {
        GameObject music = new GameObject("Musik Lari Cahaya", typeof(AudioSource), typeof(RunnerMusic));
        music.transform.SetParent(parent, false);
    }

    void Awake()
    {
        source = GetComponent<AudioSource>();
        source.playOnAwake = false;
        source.loop = true;
        source.spatialBlend = 0f;
        if (loop == null) loop = ComposeLoop();
        source.clip = loop;
        source.volume = RunnerSettings.Music * 0.16f;
        source.Play();
    }

    void Update()
    {
        source.volume = RunnerSettings.Music * 0.16f;
    }

    static AudioClip ComposeLoop()
    {
        const int rate = 22050;
        const int seconds = 4;
        float[] samples = new float[rate * seconds];
        int[] notes = { 220, 262, 330, 392, 330, 262, 294, 349,
                        220, 262, 330, 440, 392, 330, 294, 262 };
        for (int i = 0; i < samples.Length; i++)
        {
            float time = (float)i / rate;
            int step = Mathf.FloorToInt(time * 4f);
            float noteTime = time - step * 0.25f;
            float envelope = Mathf.Min(1f, noteTime * 35f) * Mathf.Clamp01((0.25f - noteTime) * 12f);
            float lead = Mathf.Sin(time * notes[step] * Mathf.PI * 2f) * envelope * 0.45f;
            float bass = Mathf.Sin(time * (step < 8 ? 110f : 98f) * Mathf.PI * 2f) * 0.15f;
            samples[i] = lead + bass;
        }
        AudioClip clip = AudioClip.Create("Lari Cahaya Theme", samples.Length, 1, rate, false);
        clip.SetData(samples, 0);
        return clip;
    }
}
