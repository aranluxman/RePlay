// swift-tools-version:5.9
// RePlay: a menu bar app that records and replays mouse and keyboard actions.
// Builds with only the Xcode Command Line Tools: run ./build.sh
import PackageDescription

let package = Package(
    name: "RePlay",
    platforms: [.macOS(.v13)],
    targets: [
        .executableTarget(
            name: "RePlay",
            path: "Sources/RePlay"
        )
    ]
)
