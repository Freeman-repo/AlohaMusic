package dev.brahmkshatriya.echo.extension.api

import okhttp3.HttpUrl

internal class YandexMusicPlaybackApi(private val transport: YandexMusicTransport) {
    suspend fun downloadInfo(token: String, trackId: String): String {
        val url = transport.endpoint("tracks", trackId, "download-info").build()
        val request = YandexMusicRequests.authenticatedRequest(token, url).build()
        return transport.text(request, "stream lookup")
    }

    suspend fun legacyDownloadInfo(url: HttpUrl): String =
        transport.text(YandexMusicRequests.mediaRequest(url).build(), "stream resolution")
}
