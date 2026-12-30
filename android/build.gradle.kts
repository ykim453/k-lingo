allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val newBuildDir: Directory =
    rootProject.layout.buildDirectory
        .dir("../../build")
        .get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)

    afterEvaluate {
        extensions.findByName("android")?.let { ext ->
            val setNdk = ext.javaClass.methods.firstOrNull {
                it.name == "setNdkVersion" &&
                    it.parameterCount == 1 &&
                    it.parameterTypes[0] == String::class.java
            }
            setNdk?.invoke(ext, "27.0.12077973")

            val setCompileSdk = ext.javaClass.methods.firstOrNull {
                it.name == "setCompileSdk" &&
                    it.parameterCount == 1 &&
                    (it.parameterTypes[0] == Int::class.javaObjectType ||
                        it.parameterTypes[0] == Int::class.javaPrimitiveType)
            }
            if (setCompileSdk != null) {
                setCompileSdk.invoke(ext, 36)
            } else {
                val compileSdkVersion = ext.javaClass.methods.firstOrNull {
                    it.name == "compileSdkVersion" &&
                        it.parameterCount == 1 &&
                        it.parameterTypes[0] == Int::class.javaPrimitiveType
                }
                compileSdkVersion?.invoke(ext, 36)
            }

            val setBuildTools = ext.javaClass.methods.firstOrNull {
                it.name == "setBuildToolsVersion" &&
                    it.parameterCount == 1 &&
                    it.parameterTypes[0] == String::class.java
            }
            setBuildTools?.invoke(ext, "36.0.0")
        }
    }
}
subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
