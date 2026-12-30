package com.buzingbee.capture

import org.json.JSONObject
import java.io.BufferedReader
import java.net.HttpURLConnection
import java.net.URL

/**
 * Tiny HTTP helper built on HttpURLConnection — no third-party dependency, so it
 * compiles on a stock Android project. Enough for the capture core's three calls
 * (sync call logs, presign, confirm) plus the signed PUT to R2.
 */
class HttpResult(val status: Int, val body: String) {
    val ok: Boolean get() = status in 200..299
    fun json(): JSONObject = if (body.isNotBlank()) JSONObject(body) else JSONObject()
}

object Http {
    private const val TIMEOUT_MS = 30000

    fun getJson(url: String, token: String, deviceId: String, readTimeoutMs: Int): HttpResult {
        val conn = open(url, "GET", token, deviceId)
        conn.readTimeout = readTimeoutMs
        return finish(conn)
    }

    fun postJson(url: String, token: String, deviceId: String, body: JSONObject): HttpResult {
        val conn = open(url, "POST", token, deviceId)
        conn.setRequestProperty("Content-Type", "application/json")
        conn.doOutput = true
        conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
        return finish(conn)
    }

    /** Signed PUT straight to object storage. No auth header; Content-Type must
     *  match the one presigned, or the signature check fails. */
    fun putBytes(url: String, contentType: String, bytes: ByteArray): HttpResult {
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = "PUT"
            connectTimeout = TIMEOUT_MS
            readTimeout = TIMEOUT_MS
            doOutput = true
            setRequestProperty("Content-Type", contentType)
            setFixedLengthStreamingMode(bytes.size)
        }
        conn.outputStream.use { it.write(bytes) }
        return finish(conn)
    }

    private fun open(url: String, method: String, token: String, deviceId: String): HttpURLConnection =
        (URL(url).openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = TIMEOUT_MS
            readTimeout = TIMEOUT_MS
            setRequestProperty("Authorization", "Bearer $token")
            setRequestProperty("X-BB-Device-Id", deviceId)
            setRequestProperty("X-BB-Client", "android")
            setRequestProperty("Accept", "application/json")
        }

    private fun finish(conn: HttpURLConnection): HttpResult {
        val status = conn.responseCode
        val stream = if (status in 200..299) conn.inputStream else (conn.errorStream ?: conn.inputStream)
        val body = stream?.bufferedReader()?.use(BufferedReader::readText) ?: ""
        conn.disconnect()
        return HttpResult(status, body)
    }
}
