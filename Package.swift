// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Lector",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(name: "Lector", targets: ["Lector"])
    ],
    targets: [
        .executableTarget(
            name: "Lector",
            path: "Sources/Lector",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("SwiftUI"),
                .linkedFramework("PDFKit"),
                .linkedFramework("Network"),
                .linkedLibrary("sqlite3")
            ]
        )
    ]
)
