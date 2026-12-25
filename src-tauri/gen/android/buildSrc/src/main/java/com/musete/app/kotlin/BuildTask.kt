import java.io.File
import org.apache.tools.ant.taskdefs.condition.Os
import org.gradle.api.DefaultTask
import org.gradle.api.GradleException
import org.gradle.api.logging.LogLevel
import org.gradle.api.tasks.Input
import org.gradle.api.tasks.TaskAction

open class BuildTask : DefaultTask() {
    @Input
    var rootDirRel: String? = null
    @Input
    var target: String? = null
    @Input
    var release: Boolean? = null

    @TaskAction
    fun assemble() {
        if (copyBuiltSharedLibIfPresent()) {
            project.logger.lifecycle("Copied prebuilt Rust library into jniLibs")
            return
        }
        val executable = """corepack""";
        try {
            runTauriCli(executable)
        } catch (e: Exception) {
            if (Os.isFamily(Os.FAMILY_WINDOWS)) {
                try {
                    runTauriCli("$executable.cmd")
                } catch (winErr: Exception) {
                    if (copyBuiltSharedLibIfPresent()) {
                        project.logger.lifecycle("Copied built Rust library into jniLibs (Windows symlink fallback)")
                        return
                    }
                    throw winErr
                }
            } else {
                throw e;
            }
        }
    }

    private fun copyBuiltSharedLibIfPresent(): Boolean {
        val rootDirRel = rootDirRel ?: return false
        val target = target ?: return false
        val release = release ?: return false
        val profileDir = if (release) "release" else "debug"
        val (rustTriple, abiFolder) = when (target) {
            "aarch64" -> "aarch64-linux-android" to "arm64-v8a"
            "armv7" -> "armv7-linux-androideabi" to "armeabi-v7a"
            "i686" -> "i686-linux-android" to "x86"
            "x86_64" -> "x86_64-linux-android" to "x86_64"
            else -> return false
        }
        val workspaceRoot = File(project.projectDir, rootDirRel)
        val builtSoCandidates = listOf(
            File(workspaceRoot, "target/$rustTriple/$profileDir/libmusete_lib.so"),
            File(workspaceRoot, "src-tauri/target/$rustTriple/$profileDir/libmusete_lib.so")
        )
        val builtSo = builtSoCandidates.firstOrNull { it.exists() } ?: return false
        val destSo = File(project.projectDir, "src/main/jniLibs/$abiFolder/libmusete_lib.so")
        destSo.parentFile.mkdirs()
        builtSo.copyTo(destSo, overwrite = true)
        if (release) {
            val stripName = if (Os.isFamily(Os.FAMILY_WINDOWS)) "llvm-strip.exe" else "llvm-strip"
            val ndkHome = System.getenv("NDK_HOME") ?: System.getenv("ANDROID_HOME")?.let { "$it/ndk" }
            val stripBin = ndkHome?.let { File(it) }?.takeIf { it.exists() }?.walkTopDown()?.firstOrNull { it.name == stripName }
            if (stripBin != null) {
                project.exec {
                    commandLine(stripBin.absolutePath, "--strip-debug", destSo.absolutePath)
                }
            }
        }
        return destSo.exists()
    }

    fun runTauriCli(executable: String) {
        val rootDirRel = rootDirRel ?: throw GradleException("rootDirRel cannot be null")
        val target = target ?: throw GradleException("target cannot be null")
        val release = release ?: throw GradleException("release cannot be null")
        val args = listOf("pnpm", "exec", "tauri", "android", "android-studio-script");

        project.exec {
            workingDir(File(project.projectDir, rootDirRel))
            executable(executable)
            args(args)
            if (project.logger.isEnabled(LogLevel.DEBUG)) {
                args("-vv")
            } else if (project.logger.isEnabled(LogLevel.INFO)) {
                args("-v")
            }
            if (release) {
                args("--release")
            }
            args(listOf("--target", target))
        }.assertNormalExitValue()
    }
}