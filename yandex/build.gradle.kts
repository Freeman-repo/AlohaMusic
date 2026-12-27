plugins {
    id("org.jetbrains.kotlin.jvm")
    alias(libs.plugins.kotlinx.serialization)
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin { jvmToolchain(17) }

dependencies {
    implementation(project(":common"))
    testImplementation("junit:junit:4.13.2")
}
