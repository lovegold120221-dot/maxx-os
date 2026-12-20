import Foundation

// M0.1 desktop contracts for Max OS for macOS (SwiftUI/AppKit target).
// Baseline: Max OS Android 0.7.3. Keep full desktop identity outside model-controlled args.

public enum ToolStatus: String, Codable, Sendable {
    case done
    case needsConfirmation = "needs_confirmation"
    case inProgress = "in_progress"
    case failed
    case cancelled
    case blocked
}

public struct ToolCall: Codable, Sendable {
    public let id: String
    public let name: String
    public let args: [String: String]

    public init(id: String, name: String, args: [String: String]) {
        self.id = id
        self.name = name
        self.args = args
    }
}

public struct ToolResult: Codable, Sendable {
    public let status: ToolStatus
    public let summary: String
    public let data: [String: String]?
    public let screenAfter: String?
    public let now: String?

    public init(
        status: ToolStatus,
        summary: String,
        data: [String: String]? = nil,
        screenAfter: String? = nil,
        now: String? = nil
    ) {
        self.status = status
        self.summary = summary
        self.data = data
        self.screenAfter = screenAfter
        self.now = now
    }
}

public struct TaskID: Hashable, Codable, Sendable {
    public let rawValue: String
    public init(_ rawValue: String) { self.rawValue = rawValue }
}

public struct ActionID: Hashable, Codable, Sendable {
    public let rawValue: String
    public init(_ rawValue: String) { self.rawValue = rawValue }
}

public struct DesktopScope: Codable, Sendable {
    public let bundleID: String?
    public let windowToken: String?
    public let browserContextID: String?
    public let tabID: String?
    public let showMeOnly: Bool

    public init(
        bundleID: String? = nil,
        windowToken: String? = nil,
        browserContextID: String? = nil,
        tabID: String? = nil,
        showMeOnly: Bool = false
    ) {
        self.bundleID = bundleID
        self.windowToken = windowToken
        self.browserContextID = browserContextID
        self.tabID = tabID
        self.showMeOnly = showMeOnly
    }
}

public struct DisplayTransform: Codable, Sendable {
    public let displayID: UInt32
    public let originX: Double
    public let originY: Double
    public let scaleFactor: Double
}

public struct TargetRef: Hashable, Codable, Sendable {
    public let localID: String
    public let observationGeneration: Int
    public let windowToken: String
    public let fingerprint: String
}

public struct TargetQuery: Codable, Sendable {
    public let role: String?
    public let identifier: String?
    public let label: String?
    public let ancestry: [String]
}

public struct Observation: Codable, Sendable {
    public let generation: Int
    public let bundleID: String
    public let pid: Int32
    public let windowToken: String
    public let documentIdentity: String?
    public let origin: String?
    public let tabID: String?
    public let capturedAt: Date
    public let elements: [TargetRef]
}

/// Bound to a single desktop action. Invalidate on focus change, geometry change, user input, or Stop.
public struct InputLease: Codable, Sendable {
    public let taskID: TaskID
    public let revision: Int
    public let generation: Int
    public let bundleID: String
    public let pid: Int32
    public let windowToken: String
    public let displayTransform: DisplayTransform
    public let targetFingerprint: String
    public let documentIdentity: String?
    public let browserContextID: String?
    public let tabID: String?
    public let origin: String?

    public func matches(observation: Observation, expectedRevision: Int) -> Bool {
        return revision == expectedRevision
            && generation == observation.generation
            && bundleID == observation.bundleID
            && pid == observation.pid
            && windowToken == observation.windowToken
            && documentIdentity == observation.documentIdentity
            && tabID == observation.tabID
            && origin == observation.origin
    }
}

public enum DesktopAction: Codable, Sendable {
    case focusWindow(windowToken: String)
    case highlight(target: TargetRef, hint: String)
    case click(target: TargetRef, button: String, count: Int)
    case typeText(target: TargetRef, text: String, clearFirst: Bool)
    case saveAs(documentID: String, folderPath: String, fileName: String)
    case revealFile(path: String)
}

public struct Postcondition: Codable, Sendable {
    public let description: String
    public let expectedPath: String?
    public let expectedTextContains: String?
}

public struct Evidence: Codable, Sendable {
    public let verified: Bool
    public let summary: String
    public let reason: String?
    public let reopenedPath: String?
}

public protocol DesktopController: Sendable {
    func observe(_ scope: DesktopScope) async throws -> Observation
    func resolve(_ query: TargetQuery, in snapshot: Observation) throws -> TargetRef
    func perform(_ action: DesktopAction, under lease: InputLease) async -> ToolResult
    func verify(_ expected: Postcondition, after action: ActionID) async -> Evidence
    func stop(_ task: TaskID) async
}
