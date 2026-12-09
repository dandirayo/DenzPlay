using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class CharacterSoundController : MonoBehaviour
{
    public AudioClip jump;
    private AudioSource audioPlayer;

    private void Start()
    {
        audioPlayer = GetComponent<AudioSource>();

    }

    public void PlayJump()
    {
        if (audioPlayer != null && jump != null)
            audioPlayer.PlayOneShot(jump, RunnerSettings.Sfx);
    }

}
