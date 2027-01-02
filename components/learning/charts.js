/* Hand-made flow charts for /learning, in plain English.

   Each line of `flow` is one box, top to bottom:
     start: / step: / end:        a box
     check: question | no: what to do      a decision; "yes" goes down
     check: question | no: ... | back: 2   the "no" box loops back to line 2
     check: ... | labels: pass,fail        other words for yes / no */

export const DAY32 = [
  {
    id: 'date-range', topic: 'Selenium', short: 'From / To date picker',
    q: 'How do you test a date range picker with From and To dates?',
    say: 'I check three things. To cannot be before From. The range limit is followed. The results match the dates, including the first and last day.',
    flow: [
      'start: Open the report page',
      'step: Pick the From date, then the To date',
      'check: Is To on or after From? | no: The app must block it or show an error',
      'check: Is the range inside the limit (like 90 days)? | no: Day 91 must be blocked',
      'step: Click Apply and read every date in the table',
      'check: Are all dates inside the range? | no: Report a bug in the filter',
      'check: Is a record at 11:59 PM on the last day shown? | no: Report a bug: the last day is cut off',
      'end: The date filter is correct',
    ],
    remember: 'The last day of a range is where most date bugs hide.',
    code: `for (WebElement d : driver.findElements(By.cssSelector("td.claim-date"))) {
    LocalDate date = LocalDate.parse(d.getText());
    assertFalse(date.isBefore(from));
    assertFalse(date.isAfter(to));
}`,
  },
  {
    id: 'drag-drop', topic: 'Selenium', short: 'Drag-and-drop upload',
    q: 'How do you test a drag-and-drop file upload area?',
    say: 'Selenium cannot drag a file from my computer. So I find the hidden file input behind the drop area and send the file path to it.',
    flow: [
      'start: Find the drop area on the page',
      'check: Is there a file input behind it? | no: Use JavaScript to fire a drop event with the file',
      'step: Send the file path to the input with sendKeys',
      'check: Does the file name show in the list? | no: Report a bug in the upload',
      'step: Now try a wrong file type and a file that is too big',
      'check: Does the server refuse the bad files? | no: Report a security bug: the page check alone is not enough',
      'end: Upload works and is safe',
    ],
    remember: 'Test the input behind the drop area, and make sure the server checks the file too.',
    code: `WebElement input = driver.findElement(
        By.cssSelector(".drop-zone input[type='file']"));
input.sendKeys(new File("src/test/resources/bill.pdf").getAbsolutePath());`,
  },
  {
    id: 'slow-network', topic: 'Playwright', short: 'Slow network test',
    q: 'How do you test the app on a slow network in Playwright?',
    say: 'I add a delay to the API response in the test. Then I can see the loader, the disabled button and any double request.',
    flow: [
      'start: Pick one important API, like search',
      'step: Use page.route to delay it by 3 seconds',
      'step: Click Search',
      'check: Does a loader show? | no: Report a bug: the user thinks nothing happened',
      'check: Is the button disabled while waiting? | no: Report a bug: the user can send it twice',
      'step: Wait for the answer to arrive',
      'check: Was only one request sent? | no: Report a bug: duplicate request',
      'end: The app is safe on a slow network',
    ],
    remember: 'Fast office Wi-Fi hides bugs that real users on mobile data see every day.',
    code: `await page.route('**/api/claims**', async route => {
  await new Promise(r => setTimeout(r, 3000));
  await route.continue();
});`,
  },
  {
    id: 'testng-groups', topic: 'TestNG', short: 'Group setup and order',
    q: 'What are @BeforeGroups and dependsOnGroups?',
    say: '@BeforeGroups runs once before the first test of a group. dependsOnGroups means: run this test only if the other group passed.',
    flow: [
      'start: The test run begins',
      'step: Run the smoke group first (like login)',
      'check: Did every smoke test pass? | no: Skip the payments group. The report shows "skipped" | labels: pass,fail',
      'step: @BeforeGroups starts the payment mock server, once',
      'step: Run all payment tests',
      'step: @AfterGroups stops the mock server, once',
      'end: The report is clean and easy to read',
    ],
    remember: 'Group setup saves time, and group dependencies keep the report honest.',
    code: `@BeforeGroups("payments")
public void startPaymentMock() { wireMock.start(); }

@Test(groups = "payments", dependsOnGroups = "smoke")
public void payClaim() { ... }`,
  },
  {
    id: 'grid-docker', topic: 'Framework', short: 'Selenium Grid in Docker',
    q: 'How do you run Selenium Grid in Docker?',
    say: 'I use the official Selenium images. One hub takes the tests and sends them to browser nodes. I add more nodes when I need more speed.',
    flow: [
      'start: Write a docker-compose file: one hub, one Chrome node',
      'step: Fix the image version so browsers do not change by surprise',
      'step: Start it with docker compose up',
      'step: Ask the Grid for its status',
      'check: Is the Grid ready? | no: Wait a little and ask again | back: 3',
      'step: Point the tests to the hub URL and run them',
      'check: Is it fast enough? | no: Add nodes: --scale chrome=3 | back: 5',
      'end: Stop and remove the containers',
    ],
    remember: 'Docker gives every run the same browsers, and scaling is one command.',
    code: `docker compose up -d --scale chrome=3
mvn test -Dgrid.url=http://localhost:4444`,
  },
  {
    id: 'anagrams', topic: 'Java', short: 'Group anagrams',
    q: 'Java: group words that are anagrams of each other.',
    say: 'Anagrams have the same letters. If I sort the letters, they all get the same key. I use that key in a map.',
    flow: [
      'start: Take the next word, like "silent"',
      'step: Make it lower case and sort its letters: "eilnst"',
      'step: Use the sorted letters as the key',
      'check: Is this key already in the map? | no: Make a new empty list for this key',
      'step: Add the word to the list for that key',
      'check: Was this the last word? | no: Go back and take the next word | back: 0',
      'end: Each list in the map is one anagram group',
    ],
    remember: 'Same letters give the same sorted key, so the map groups them for me.',
    code: `for (String w : words) {
    char[] c = w.toLowerCase().toCharArray();
    Arrays.sort(c);
    groups.computeIfAbsent(new String(c), k -> new ArrayList<>()).add(w);
}`,
  },
  {
    id: 'big-id', topic: 'API', short: 'Very large IDs',
    q: 'The API returns a very large ID, and the UI shows a different number. Why?',
    say: 'JavaScript numbers are exact only up to about 9 quadrillion (2 to the power 53). A bigger ID gets rounded in the browser. The fix is to send the ID as text.',
    flow: [
      'start: Create a record with a very large ID',
      'step: Read the ID from the raw API response, as text',
      'step: Read the ID shown on the screen',
      'check: Are both IDs the same? | no: The browser rounded it. Ask for the ID as a string in JSON',
      'step: Open the record from the screen',
      'check: Is it the right record? | no: Report a serious bug: the user sees the wrong record',
      'end: Large IDs are safe',
    ],
    remember: 'Big IDs and money should travel as strings, or precision is lost on the way.',
    code: `String raw = given().get("/claims/latest").asString();
String id = JsonPath.from(raw).getString("claimId");  // keep as text
assertEquals(driver.findElement(By.id("claim-id")).getText(), id);`,
  },
  {
    id: 'misspelled-field', topic: 'API', short: 'Misspelled field',
    q: 'A user sends "amout" instead of "amount". What should the API do?',
    say: 'Many APIs ignore unknown fields, so the value is lost and nobody knows. I want a clear 400 error that names the wrong field.',
    flow: [
      'start: Send a request with "amout": 5000',
      'check: Does the API return 400? | no: The value is lost silently. Report a bug',
      'check: Does the error name the field "amout"? | no: Ask for a clearer error message',
      'step: Now send an extra field: "status": "APPROVED"',
      'check: Is the extra field refused or ignored? | no: Report a security bug: a user can approve their own claim',
      'end: The API protects the data',
    ],
    remember: 'Silently ignoring a field turns a typo into missing data.',
    code: `given().contentType("application/json")
    .body("{ \\"memberId\\": \\"M101\\", \\"amout\\": 5000 }")
.when().post("/claims")
.then().statusCode(400)
    .body("errors[0].field", equalTo("amout"));`,
  },
  {
    id: 'duplicate-claims', topic: 'SQL', short: 'Possible duplicates',
    q: 'SQL: find possible duplicate claims within 7 days.',
    say: 'I join the claims table to itself. I keep pairs with the same member, hospital and amount, with dates 7 days apart or less.',
    flow: [
      'start: Take claim A and claim B from the same table',
      'check: Same member, hospital and amount? | no: Not a duplicate. Drop the pair',
      'check: Is the ID of A smaller than the ID of B? | no: Drop it, so each pair shows only once',
      'check: Are the dates 7 days apart or less? | no: Too far apart. Drop the pair',
      'check: Are both claims still active? | no: Leave out cancelled claims',
      'end: Show the pair as a possible duplicate',
    ],
    remember: 'Self-join on what must match, then a date window for what is close.',
    code: `SELECT a.claim_id, b.claim_id, a.amount
FROM   claims a
JOIN   claims b ON  a.member_id   = b.member_id
                AND a.hospital_id = b.hospital_id
                AND a.amount      = b.amount
                AND a.claim_id    < b.claim_id
WHERE  ABS(b.claim_date - a.claim_date) <= 7;`,
  },
  {
    id: 'team-tool', topic: 'Interview', short: 'A tool you built',
    q: 'Tell me about a tool you built to help your team.',
    say: 'Use STAR: Situation, Task, Action, Result. Tell one short, true story and end with a number.',
    flow: [
      'start: Situation: what boring task did the team repeat?',
      'step: Task: what did you want to make faster?',
      'step: Action: what small tool did you build?',
      'step: How did you help others use it? (a demo, a short guide)',
      'check: Do you have a number for the result? | no: Work it out: time before, and time after',
      'step: Result: say the number clearly',
      'end: Finish with what you would do better next time',
    ],
    remember: 'Fix the small things that waste the whole team’s time.',
  },
];

export const TOPICS = [
  {
    id: 'selenium-works', topic: 'Selenium', short: 'How Selenium works',
    q: 'What happens when Selenium clicks a button?',
    say: 'My code talks to a driver. The driver talks to the real browser. The answer comes back the same way.',
    flow: [
      'start: Your Java code says: click()',
      'step: Selenium turns it into an HTTP request (W3C WebDriver)',
      'step: The browser driver, like ChromeDriver, gets the request',
      'step: The driver tells the real browser to click',
      'check: Was the click possible? | no: An error comes back, like "click intercepted"',
      'end: Success comes back and your code runs the next line',
    ],
    remember: 'Code, driver, browser. Then back again.',
  },
  {
    id: 'locator', topic: 'Selenium', short: 'Choose a locator',
    q: 'How do you choose a good locator?',
    say: 'I start with the most stable choice and move down only when I must.',
    flow: [
      'start: You need to find an element',
      'check: Does it have a unique, fixed id? | no: Look for a test id, like data-testid. If there is one, use it',
      'check: Is the id the same after a page refresh? | no: It is a random id. Use a short CSS selector',
      'check: Does it match only one element? | no: Add a parent to make it exact',
      'end: Save the locator in the page object',
    ],
    remember: 'id first, then test id, then CSS. XPath when you need text or a parent.',
  },
  {
    id: 'waits', topic: 'Selenium', short: 'Explicit wait',
    q: 'How does an explicit wait work?',
    say: 'It checks again and again until the condition is true or the time is over. It does not waste time like a fixed sleep.',
    flow: [
      'start: Wait up to 10 seconds for the button',
      'step: Check: is the button clickable now?',
      'check: Is it ready? | no: Time left? Wait half a second and check again. No time left? Timeout error | back: 1',
      'step: Stop waiting at once',
      'end: Click the button',
    ],
    remember: 'Wait for the condition, not for the clock.',
  },
  {
    id: 'playwright-works', topic: 'Playwright', short: 'Auto-wait in Playwright',
    q: 'How does Playwright auto-wait before a click?',
    say: 'Before it clicks, Playwright checks that the element is ready. It keeps trying until it is ready or the time is over.',
    flow: [
      'start: Your test says: click the Save button',
      'step: Find the element with the locator',
      'check: Is it visible? | no: Try again | back: 1',
      'check: Has it stopped moving? | no: Try again | back: 1',
      'check: Is it enabled, with nothing covering it? | no: Try again | back: 1',
      'end: Click',
    ],
    remember: 'Visible, stable, enabled, not covered. Then click.',
  },
  {
    id: 'browser-context', topic: 'Playwright', short: 'Browser contexts',
    q: 'Why are Playwright tests isolated?',
    say: 'Each test gets its own browser context. It is like a new private window, so cookies and logins do not mix.',
    flow: [
      'start: A worker starts one browser',
      'step: Test 1 gets a new, clean context',
      'step: Test 1 opens a page, logs in and runs its checks',
      'step: The context is closed. Its cookies are gone',
      'check: Are there more tests? | no: Close the browser and finish',
      'end: The next test gets its own new context',
    ],
    remember: 'One browser, many clean private windows.',
  },
  {
    id: 'testng-order', topic: 'TestNG', short: 'TestNG run order',
    q: 'In what order do TestNG annotations run?',
    say: 'From big to small, then back out: suite, test, class, method. The After methods run in the opposite order.',
    flow: [
      'start: @BeforeSuite: once, for everything',
      'step: @BeforeTest: once for each test tag in the XML',
      'step: @BeforeClass: once for each class',
      'step: @BeforeMethod: before every test',
      'step: @Test: the real check',
      'step: @AfterMethod: after every test (take a screenshot on failure)',
      'check: Was this the last test in the class? | no: Run the next test | back: 3',
      'end: @AfterClass, then @AfterTest, then @AfterSuite',
    ],
    remember: 'Go in: suite, test, class, method. Come out the other way.',
  },
  {
    id: 'framework', topic: 'Framework', short: 'Framework layers',
    q: 'How is a good test framework built?',
    say: 'In layers. Each layer has one job. When something changes, I fix one place only.',
    flow: [
      'start: Test: says what to check, in simple steps',
      'step: Page object or API client: knows how to do each step',
      'step: Driver or request setup: opens the browser or builds the request',
      'step: Config and test data: which environment, which user',
      'step: The application under test',
      'end: Report: result, logs and screenshots',
    ],
    remember: 'Tests say what. Page objects know how.',
  },
  {
    id: 'flaky', topic: 'Framework', short: 'Fix a flaky test',
    q: 'A test passes sometimes and fails sometimes. What do you do?',
    say: 'I do not just add a retry. I find the real reason first.',
    flow: [
      'start: A test fails, then passes on the next run',
      'step: Open the log, screenshot or trace of the failed run',
      'check: Did it wait properly? | no: Replace the sleep with a wait for a condition',
      'check: Does it use its own data? | no: Create new data for each test',
      'check: Is the environment healthy? | no: Fix the environment and add a health check',
      'check: Is the app itself correct? | no: It is a real bug. Report it',
      'end: Run it 20 times. All pass? It is fixed',
    ],
    remember: 'A retry hides the problem. A reason fixes it.',
  },
  {
    id: 'ci', topic: 'Framework', short: 'CI/CD pipeline',
    q: 'Where do tests run in a CI/CD pipeline?',
    say: 'Fast tests run first, slow tests run later. A failure stops the code from moving ahead.',
    flow: [
      'start: A developer pushes code',
      'step: Build the code and run unit tests',
      'check: Did they pass? | no: Stop. Tell the developer | labels: pass,fail',
      'step: Deploy to the QA environment',
      'step: Run smoke tests, then API and UI tests',
      'check: Did they pass? | no: Stop the release. Check the report | labels: pass,fail',
      'step: Deploy to production',
      'end: Run a small, safe smoke test on production',
    ],
    remember: 'Fast tests first. A red build goes no further.',
  },
  {
    id: 'api-test', topic: 'API', short: 'Test an API',
    q: 'How do you test one API from start to end?',
    say: 'I check the status, the body, the database and the bad cases. Status 200 alone is not enough.',
    flow: [
      'start: Read the API document',
      'step: Send a correct request',
      'check: Is the status code right? | no: Report it with the request and response',
      'check: Are the body fields and types right? | no: Report the wrong field',
      'check: Is the data saved correctly in the database? | no: Report a data bug',
      'step: Send bad requests: missing field, wrong type, no token',
      'check: Is every error clear and correct? | no: Report the wrong error',
      'end: Add all these cases to the automated suite',
    ],
    remember: 'Status, body, database, bad cases.',
  },
  {
    id: 'auth', topic: 'API', short: '401 or 403?',
    q: 'What is the difference between 401 and 403?',
    say: '401 means: I do not know who you are. 403 means: I know you, but you are not allowed.',
    flow: [
      'start: A request comes to the API',
      'check: Is there a valid token? | no: 401: please log in',
      'check: Is this user allowed to do this? | no: 403: you are not allowed',
      'check: Does the record exist? | no: 404: not found',
      'check: Is the request data correct? | no: 400: fix your request',
      'end: 200: here is your answer',
    ],
    remember: '401 is about who you are. 403 is about what you can do.',
  },
  {
    id: 'sql-join', topic: 'SQL', short: 'Choose a join',
    q: 'Which SQL join should you use?',
    say: 'I ask one thing first: do I want to keep rows that have no match?',
    flow: [
      'start: You have two tables: members and claims',
      'check: Do you also need rows with no match? | no: INNER JOIN: only rows that match in both',
      'check: Do you need them from both tables? | no: LEFT JOIN: all members, with or without a claim',
      'end: FULL JOIN: everything from both tables',
    ],
    remember: 'To find missing rows: LEFT JOIN, then keep where the right side is NULL.',
  },
  {
    id: 'java-task', topic: 'Java', short: 'Live coding round',
    q: 'How do you solve a live Java task in an interview?',
    say: 'I talk while I work. First a simple answer that works, then a better one.',
    flow: [
      'start: Repeat the question in your own words',
      'step: Ask about special cases: empty, null, duplicates',
      'step: Say your plan before you type',
      'step: Write the simple version',
      'step: Test it by hand with one small example',
      'check: Is the output right? | no: Fix it, and say what was wrong | back: 4',
      'step: Say how fast it is, like O(n)',
      'end: Offer one way to make it better',
    ],
    remember: 'A simple answer that works beats a clever one that does not.',
  },
  {
    id: 'llm-test', topic: 'AI testing', short: 'Test an AI answer',
    q: 'How do you test an AI (LLM) feature?',
    say: 'The words change every time, so I do not match exact text. I check the shape, the facts and the meaning, and I use a pass score.',
    flow: [
      'start: Collect real questions with known good answers',
      'step: Ask the AI every question',
      'check: Is the shape right (like valid JSON)? | no: Fail: wrong format',
      'check: Are the facts in the source? | no: Fail: the AI made it up',
      'check: Is it safe, with no private data? | no: Fail: block it',
      'step: Count how many answers passed',
      'check: Is the score above the limit, like 95%? | no: Do not release. Fix the prompt or data and run again | back: 1',
      'end: Release, and keep watching real answers',
    ],
    remember: 'Shape, facts, safety, score.',
  },
  {
    id: 'rag', topic: 'AI testing', short: 'How RAG works',
    q: 'What is RAG, and where can it fail?',
    say: 'RAG finds the right documents first. Then the AI answers only from them. I test the search and the answer separately.',
    flow: [
      'start: The user asks a question',
      'step: Search the documents for the closest parts',
      'check: Did it find the right parts? | no: Search problem. Fix how documents are split or searched',
      'step: Give the question and those parts to the AI',
      'check: Does the answer use only those parts? | no: Answer problem. The AI made something up',
      'end: Show the answer with its source',
    ],
    remember: 'Wrong document or wrong answer? Test each one alone.',
  },
  {
    id: 'bug-life', topic: 'Testing basics', short: 'Life of a bug',
    q: 'What is the life cycle of a bug?',
    say: 'New, assigned, fixed, retested, closed. If the fix does not work, it is opened again.',
    flow: [
      'start: New: the tester finds and reports it',
      'check: Is it a real bug? | no: Rejected, duplicate, or fix later',
      'step: Assigned: a developer takes it',
      'step: Fixed: the developer changes the code',
      'step: Retest: the tester checks the fix',
      'check: Is it really fixed? | no: Reopened: back to the developer | back: 2',
      'end: Closed',
    ],
    remember: 'Only a passed retest closes a bug.',
  },
];
