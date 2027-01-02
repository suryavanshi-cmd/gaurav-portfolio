export const metadata = {
  title: 'e-Yantra IIT Bombay — Team Lead',
  description: 'Gaurav Suryavanshi’s AgriBot team leadership and Sentinel Drone competition resources.',
  alternates: { canonical: '/E-YantraIITBombay' },
};

export default function YantraPage() {
  return (
    <main id="main" className="ey">
      <style>{`.ey{max-width:940px;margin:auto;padding:clamp(76px,10vw,125px) 22px 90px;line-height:1.55}
.ey h1,.ey h2,.ey p{margin:0}
.ey h1{font-size:clamp(34px,5vw,62px);line-height:1.07;letter-spacing:-.047em;margin:16px 0 22px;text-wrap:balance}
.ey h2{font-size:clamp(24px,3vw,34px);letter-spacing:-.03em;margin:8px 0}
.ey p{color:var(--fg-2);max-width:68ch}
.ey small{color:var(--accent);font:600 12px monospace;text-transform:uppercase;letter-spacing:.09em}
.ey section,.ey details{margin-top:38px;padding-top:26px;border-top:1px solid var(--line-2)}
.ey a{color:var(--accent);text-decoration:underline;text-underline-offset:4px}
.ey nav{display:flex;gap:12px 24px;flex-wrap:wrap;margin:18px 0;font-weight:550}
.ey .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,315px),1fr));gap:12px;margin:22px 0}
.ey .steps a{display:block;background:var(--bg-soft);padding:21px;border-radius:16px;text-decoration:none;border:1px solid var(--line)}
.ey .steps a:hover{border-color:var(--accent)}
.ey strong{display:block;color:var(--fg);font-size:19px;margin:6px 0}
.ey .steps p,.ey details{font-size:15px}
.ey summary{cursor:pointer;font-weight:650;margin-bottom:12px}`}</style>
      <small>Gaurav Suryavanshi / Robotics</small>
      <h1>e-Yantra IIT Bombay — Team Lead</h1>
      <p>I led an AgriBot team in the 2021–22 e-Yantra Robotics Competition organised by IIT Bombay. The following season, my team took on the Sentinel Drone theme.</p>
      <section>
        <small>2021–22 / Team Lead</small>
        <h2>AgriBot</h2>
        <p>The challenge brought robotics into a simulated farm. The theme repository contains the base software and task materials. The tomato tracker explores how a robot can identify fruit using colour, contours and circular shapes.</p>
        <nav aria-label="AgriBot resources">
          <a href="https://github.com/gauravsuryvanshi06/eYRC-2021_Agribot">AgriBot theme repository ↗</a>
          <a href="https://github.com/gauravsuryvanshi06/tomato_tracker_py">Tomato detection reference ↗</a>
        </nav>
      </section>
      <section>
        <small>2022–23 / Theme assignment</small>
        <h2>Sentinel Drone</h2>
        <p>How can a drone turn an object in a camera frame into a point on a map? The competition briefs below cover flight control, computer vision and mapping. The e-Yantra forum may require sign-in.</p>
        <nav aria-label="Sentinel Drone resources">
          <a href="https://discuss.e-yantra.org/t/sentinel-drone-storyline/10566">Theme brief ↗</a>
          <a href="https://github.com/gauravsuryvanshi06/ROS">ROS and PID control reference ↗</a>
          <a href="https://portal.e-yantra.org/">Competition portal ↗</a>
        </nav>
        <div className="steps">
          <a href="https://discuss.e-yantra.org/t/task-0-sentinel-drone/10517">
            <small>Task 0 ↗</small>
            <strong>Set up the simulator</strong>
            <p>Prepare the drone simulation environment and check the Python tools.</p>
          </a>
          <a href="https://discuss.e-yantra.org/t/task-1a-building-a-control-system/11045">
            <small>Task 1A ↗</small>
            <strong>Stabilise the quadcopter</strong>
            <p>Use PID feedback to correct drift and hold the drone at a target position.</p>
          </a>
          <a href="https://discuss.e-yantra.org/t/task-1b-geo-referencing-aerial-image-using-qgis/18413">
            <small>Task 1B ↗</small>
            <strong>Align aerial imagery</strong>
            <p>Match landmarks in a camera image to known map coordinates in QGIS.</p>
          </a>
          <a href="https://discuss.e-yantra.org/t/task-2b-detect-colored-object-from-the-given-image-and-find-its-pixel-co-ordinates/21816">
            <small>Task 2B ↗</small>
            <strong>Detect a coloured object</strong>
            <p>Find the target in a still image and report its pixel coordinates.</p>
          </a>
          <a href="https://discuss.e-yantra.org/t/task-2c-detecting-suspecious-objects-using-drone/21140">
            <small>Task 2C ↗</small>
            <strong>Survey the arena</strong>
            <p>Scan the simulated city with the drone camera and locate objects in flight.</p>
          </a>
          <a href="https://discuss.e-yantra.org/t/task-2d-finding-geolocation-of-the-suspecious-objects-using-drone/23053">
            <small>Task 2D ↗</small>
            <strong>Map the detection</strong>
            <p>Convert the detected position into geographic coordinates and plot it on a map.</p>
          </a>
        </div>
      </section>
      <details>
        <summary>Participant records · Gmail sign-in required</summary>
        <p>These shortcuts search the signed-in Gmail account. Only the recipient can access the original messages. The May 2022 notice announced certificate availability on the competition portal.</p>
        <nav aria-label="Participant email searches">
          <a href="https://mail.google.com/mail/u/0/#search/in%3Aanywhere%20subject%3A%22e-Yantra%20Robotics%20Competition%3A%20Team%20Registration%22">Team registration</a>
          <a href="https://mail.google.com/mail/u/0/#search/in%3Aanywhere%20subject%3A%22%5BeYRC%202021-22%5D%20e-Yantra%2C%20IIT%20Bombay%3A%20Thank%20you%20for%20participating%22">Participation confirmation</a>
          <a href="https://mail.google.com/mail/u/0/#search/in%3Aanywhere%20subject%3A%22%5BAction%20Required%5D%20eYRC2021-22%3A%20Download%20Certificate%22">Certificate notice</a>
          <a href="https://mail.google.com/mail/u/0/#search/in%3Aanywhere%20subject%3A%22%5BeYRC%202022-23%5D%20Theme%20Assignment%22">Theme assignment</a>
          <a href="https://mail.google.com/mail/u/0/#search/in%3Aanywhere%20subject%3A%22Sentinel%20Drone%22">Sentinel Drone tasks</a>
        </nav>
      </details>
    </main>
  );
}
