using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

public static class SurvivalCosmetics
{
    static readonly string[] SkinNames = { "Asli", "Teknisi Biru", "Penjaga Ungu" };
    static readonly Color[] SkinTints =
    {
        Color.white, new Color(0.3f, 0.65f, 1f), new Color(0.74f, 0.43f, 1f)
    };

    public static int SkinCount { get { return SkinNames.Length; } }
    public static string SkinName(int index) { return SkinNames[index]; }

    public static bool IsBody(Renderer renderer, Transform character)
    {
        for (Transform part = renderer.transform; part != null && part != character; part = part.parent)
            if (part.name == "Gun" || part.name == "GunBarrelEnd")
                return false;
        return true;
    }

    public static void ApplySkin(PlayerHealth player, int skin)
    {
        if (player == null)
            return;
        foreach (SkinnedMeshRenderer renderer in player.GetComponentsInChildren<SkinnedMeshRenderer>())
            if (IsBody(renderer, player.transform))
                Tint(renderer, skin);
    }

    public static void Tint(Renderer renderer, int skin)
    {
        MaterialPropertyBlock block = new MaterialPropertyBlock();
        Material[] materials = renderer.sharedMaterials;
        for (int i = 0; i < materials.Length; i++)
        {
            Material material = materials[i];
            if (material == null)
                continue;
            string property = material.HasProperty("_BaseColor") ? "_BaseColor" : "_Color";
            if (!material.HasProperty(property))
                continue;
            renderer.GetPropertyBlock(block, i);
            Color original = material.GetColor(property);
            Color tinted = original * SkinTints[skin];
            tinted.a = original.a;
            block.SetColor(property, tinted);
            renderer.SetPropertyBlock(block, i);
        }
    }
}

public sealed class SurvivalCharacterPreview : MonoBehaviour, IDragHandler
{
    const int PreviewLayer = 31;
    static readonly Vector3 StudioPosition = new Vector3(2000f, 50f, 2000f);
    readonly List<Mesh> meshes = new List<Mesh>();
    readonly List<MeshRenderer> bodyRenderers = new List<MeshRenderer>();
    RawImage view;
    RenderTexture target;
    GameObject studio;
    Transform model;
    Camera previewCamera;
    Light previewLight;

    public bool Show(PlayerHealth player, int skin)
    {
        Close();
        if (player == null)
            return false;

        view = GetComponent<RawImage>();
        studio = new GameObject("Survival Character Studio");
        studio.transform.position = StudioPosition;
        model = new GameObject("Preview Model").transform;
        model.SetParent(studio.transform, false);
        var renderers = player.GetComponentsInChildren<SkinnedMeshRenderer>();
        Quaternion inverseRotation = Quaternion.Inverse(player.transform.rotation);
        Bounds bounds = new Bounds();
        foreach (SkinnedMeshRenderer source in renderers)
        {
            if (source.sharedMesh == null)
                continue;
            Mesh mesh = new Mesh();
            meshes.Add(mesh);
            source.BakeMesh(mesh);
            if (mesh.vertexCount == 0)
                continue;

            GameObject part = new GameObject(source.name, typeof(MeshFilter), typeof(MeshRenderer));
            part.layer = PreviewLayer;
            part.transform.SetParent(model, false);
            part.transform.localPosition = inverseRotation * (source.transform.position - player.transform.position);
            part.transform.localRotation = inverseRotation * source.transform.rotation;
            part.transform.localScale = source.transform.lossyScale;
            part.GetComponent<MeshFilter>().sharedMesh = mesh;
            MeshRenderer renderer = part.GetComponent<MeshRenderer>();
            renderer.sharedMaterials = source.sharedMaterials;
            if (SurvivalCosmetics.IsBody(source, player.transform))
                bodyRenderers.Add(renderer);
            if (model.childCount == 1)
                bounds = renderer.bounds;
            else
                bounds.Encapsulate(renderer.bounds);
        }

        if (model.childCount == 0)
        {
            Close();
            return false;
        }

        Vector3 pivot = bounds.center - StudioPosition;
        foreach (Transform part in model)
            part.localPosition -= pivot;

        float extent = Mathf.Max(0.5f, bounds.extents.magnitude);
        target = new RenderTexture(384, 320, 16);
        if (!target.Create())
        {
            Close();
            return false;
        }

        previewCamera = new GameObject("Preview Camera", typeof(Camera)).GetComponent<Camera>();
        previewCamera.enabled = false;
        previewCamera.transform.SetParent(studio.transform, false);
        previewCamera.transform.localPosition = new Vector3(0f, 0.2f, 1f).normalized * (extent * 3f + 1f);
        previewCamera.transform.LookAt(StudioPosition, Vector3.up);
        previewCamera.clearFlags = CameraClearFlags.SolidColor;
        previewCamera.backgroundColor = new Color(0.075f, 0.12f, 0.18f);
        previewCamera.cullingMask = 1 << PreviewLayer;
        previewCamera.orthographic = true;
        previewCamera.orthographicSize = extent * 1.12f;
        previewCamera.farClipPlane = extent * 6f + 4f;
        previewCamera.targetTexture = target;
        previewLight = new GameObject("Preview Light", typeof(Light)).GetComponent<Light>();
        previewLight.transform.SetParent(studio.transform, false);
        previewLight.transform.localPosition = new Vector3(-extent, extent * 1.5f, extent * 2f);
        previewLight.type = LightType.Point;
        previewLight.intensity = 1.8f;
        previewLight.range = extent * 7f;
        previewLight.cullingMask = 1 << PreviewLayer;
        previewLight.enabled = false;
        view.texture = target;
        view.enabled = true;
        model.localRotation = Quaternion.Euler(0f, 18f, 0f);
        ApplySkin(skin);
        return true;
    }

    public void ApplySkin(int skin)
    {
        foreach (MeshRenderer renderer in bodyRenderers)
            SurvivalCosmetics.Tint(renderer, skin);
        RenderView();
    }

    public void OnDrag(PointerEventData eventData)
    {
        if (model == null || eventData.button != PointerEventData.InputButton.Left)
            return;
        model.Rotate(Vector3.up, -eventData.delta.x * 0.6f, Space.Self);
        RenderView();
    }

    void RenderView()
    {
        if (previewCamera == null)
            return;
        previewLight.enabled = true;
        try
        {
            previewCamera.Render();
        }
        finally
        {
            previewLight.enabled = false;
        }
    }

    void OnDisable() { Close(); }

    void Close()
    {
        if (view != null)
        {
            view.texture = null;
            view.enabled = false;
        }
        if (previewCamera != null)
            previewCamera.targetTexture = null;
        if (studio != null)
        {
            studio.SetActive(false);
            Destroy(studio);
        }
        if (target != null)
        {
            target.Release();
            Destroy(target);
        }
        foreach (Mesh mesh in meshes)
            Destroy(mesh);
        meshes.Clear();
        bodyRenderers.Clear();
        studio = null;
        model = null;
        target = null;
        previewCamera = null;
        previewLight = null;
    }
}
