import XCTest

final class CampaignTests: XCTestCase {
    @MainActor func testBattle() throws {
        continueAfterFailure = false
        XCUIDevice.shared.orientation = .landscapeRight
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.waitForExistence(timeout: 10))
        func shot(_ title: String) {
            let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
            image.name = title
            image.lifetime = .keepAlways
            add(image)
        }
        func tap(_ label:String) {
            let item = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", label)).firstMatch
            XCTAssertTrue(item.waitForExistence(timeout: 15), "Missing \(label)\n\(app.debugDescription.prefix(2600))")
            if ["Close view", "Full field", "Pause", "Game speed", "Judgement", "Sell"].contains(label) {
                let box = item.frame
                XCTAssertTrue(app.frame.contains(box), "\(label) outside the screen: \(box)")
                XCTAssertTrue((44...70).contains(box.width) && (44...70).contains(box.height), "\(label) bad hit area: \(box)")
            }
            item.tap()
        }
        let start = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'campaign'" )).firstMatch
        XCTAssertTrue(start.waitForExistence(timeout: 10), String(app.debugDescription.prefix(2000)))
        start.tap()
        let order = app.buttons.matching(NSPredicate(format:"label CONTAINS[c] 'The Order'")).firstMatch
        XCTAssertTrue(order.waitForExistence(timeout: 15),String(app.debugDescription.prefix(2000)))
        order.tap()
        tap("To battle")
        tap("Judgement")
        XCTAssertTrue(app.staticTexts["Deal 105 damage to every invader."].waitForExistence(timeout: 2), "Power tap did not show its effect")
        tap("Sell")
        XCTAssertTrue(app.staticTexts["Tap a defender to sell"].waitForExistence(timeout: 4), "Sell mode did not activate")
        tap("Brother Bonk")
        tap("Lane 2, tile 6")
        tap("Holy Water Sprinkler")
        tap("Lane 5, tile 1")
        tap("Collection Plate")
        tap("Lane 3, tile 2")
        shot("Deployment")
        tap("Start wave")
        Thread.sleep(forTimeInterval: 4.6)
        shot("First wave")
        tap("Close view")
        Thread.sleep(forTimeInterval: 1.45)
        shot("Book and horns")
        tap("Full field")
        tap("Field orders")
        shot("Scout")
        // WKWebView exposes the pressed state of lane selectors as switches.
        let lanes = app.switches.matching(NSPredicate(format: "label BEGINSWITH 'Choose lane '"))
        let fifth = lanes.matching(NSPredicate(format: "label BEGINSWITH 'Choose lane 5,'"))
        XCTAssertTrue(fifth.firstMatch.waitForExistence(timeout: 5))
        XCTAssertEqual(lanes.count, 5)
        XCTAssertEqual(fifth.count, 1)
        for lane in lanes.allElementsBoundByIndex {
            XCTAssertTrue(app.frame.contains(lane.frame) && lane.frame.width >= 44 && lane.frame.height >= 44)
        }
        fifth.firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Lane 5 · Pick one order"].waitForExistence(timeout: 3))
        XCTAssertEqual(fifth.firstMatch.value as? String, "1")
        tap("Guard")
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Guard 5'")).firstMatch.waitForExistence(timeout: 3))
        shot("Guard active")
        tap("Game speed")
        tap("Pause")
        tap("Resume")
        tap("Pause")
        for _ in 0..<3 {
            tap("Restart")
            XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'Start wave'")).firstMatch.waitForExistence(timeout: 5))
            tap("Pause")
            XCTAssertTrue(app.buttons["Leave"].waitForExistence(timeout: 5), "Pause after restart did not open the menu")
        }
        tap("Leave")
        XCTAssertTrue(app.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'To battle'")).firstMatch.waitForExistence(timeout: 5))
    }
}
