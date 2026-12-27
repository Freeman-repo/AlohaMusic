package dev.brahmkshatriya.echo.extensions.builtin

import dev.brahmkshatriya.echo.BuildConfig
import dev.brahmkshatriya.echo.R
import dev.brahmkshatriya.echo.common.models.ExtensionType
import dev.brahmkshatriya.echo.common.models.ImageHolder.Companion.toResourceImageHolder
import dev.brahmkshatriya.echo.common.models.ImportType
import dev.brahmkshatriya.echo.common.models.Metadata
import dev.brahmkshatriya.echo.extensions.ExtensionLoader

/** The music service that ships inside AlohaMusic. */
object Services {
    const val NAV_YANDEX = 0

    val yandex = Metadata(
        className = "YandexMusicExtension",
        path = "",
        importType = ImportType.BuiltIn,
        type = ExtensionType.MUSIC,
        id = "yandex_music",
        name = "Yandex Music",
        description = "Stream from your own Yandex Music account.",
        version = "v${BuildConfig.VERSION_CODE}",
        author = "bronenosez1337, adapted for AlohaMusic",
        repoUrl = "https://github.com/bronenosez1337/echo-yandex-music-extension",
        icon = R.drawable.ic_ext_yandex.toResourceImageHolder(),
    )

    /** Yandex songs are for streaming only, so the app offers no download button. */
    fun isStreamOnly(extensionId: String?) = extensionId == yandex.id

    /** Makes Yandex Music the active service. Returns false if it already was, or is disabled. */
    fun showYandex(loader: ExtensionLoader): Boolean {
        if (loader.current.value?.id == yandex.id) return false
        val extension = loader.music.value.find { it.id == yandex.id && it.isEnabled } ?: return false
        loader.setupMusicExtension(extension, true)
        return true
    }
}
