// Text, parameters and code for the 8 effects.
// To rename or reorder effects, edit title / short / lesson in EFFECTS below.
// Behaviour comes from `mode` (camera / skeleton / angle / feedback / press / curl / posture / squat),
// so move the whole object when reordering.

const SETUP_CODE = `import cv2
import mediapipe as mp
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils
import math`;

const CAMERA_CODE = `CAMERA_INDEX = 0
cap = cv2.VideoCapture(CAMERA_INDEX)
cap.set(cv2.CAP_PROP_FRAME_WIDTH, 1280)
cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 720)
if not cap.isOpened():
    raise RuntimeError(
        "Cannot open camera. Try camera 1."
    )`;

const PROCESS_CODE = `def process_frame(pose, frame):
    rgb_frame = cv2.cvtColor(
        frame, cv2.COLOR_BGR2RGB
    )
    rgb_frame.flags.writeable = False
    return pose.process(rgb_frame)

def draw_skeleton(frame, results):
    if results.pose_landmarks is None:
        cv2.putText(
            frame, "Move into view",
            (40, 70), cv2.FONT_HERSHEY_SIMPLEX,
            1.4, (0, 0, 255), 2
        )
        return False
    mp_drawing.draw_landmarks(
        frame, results.pose_landmarks,
        mp_pose.POSE_CONNECTIONS
    )
    return True`;

const ANGLE_CODE = `def calculate_angle(a, b, c):
    ax, ay = a
    bx, by = b
    cx, cy = c
    ux, uy = ax - bx, ay - by      # elbow -> shoulder
    vx, vy = cx - bx, cy - by      # elbow -> wrist
    if math.hypot(ux, uy) == 0 or math.hypot(vx, vy) == 0:
        return None
    radians = math.atan2(vy, vx) - math.atan2(uy, ux)
    angle = abs(math.degrees(radians))
    if angle > 180:
        angle = 360 - angle
    return angle

def get_arm_points(results, width, height):
    if results.pose_landmarks is None:
        return None
    landmarks = results.pose_landmarks.landmark
    points = []
    for index in [11, 13, 15]:     # left shoulder, elbow, wrist
        point = landmarks[index]
        if point.visibility < 0.7:
            return None
        x = int(point.x * width)
        y = int(point.y * height)
        points.append((x, y))
    return points

def draw_arm_angle(frame, points):
    if points is None:
        return None
    angle = calculate_angle(*points)
    if angle is None:
        return None
    shoulder, elbow, wrist = points
    cv2.line(frame, shoulder, elbow, (0, 255, 0), 4)
    cv2.line(frame, elbow, wrist, (0, 255, 0), 4)
    cv2.putText(
        frame, f"Angle: {angle:.0f} deg", (40, 140),
        cv2.FONT_HERSHEY_SIMPLEX, 1.4,
        (255, 255, 255), 2
    )
    return angle`;

const FEEDBACK_CODE = `BENT = {{BENT}}
STRAIGHT = {{STRAIGHT}}

def get_feedback(angle):
    if angle is None or not math.isfinite(angle):
        return "UNKNOWN", "Show arm", (160, 160, 160)
    if angle <= BENT:
        return "BENT", "Bent", (255, 255, 0)
    if angle >= STRAIGHT:
        return "STRAIGHT", "Straight", (0, 255, 0)
    return "MIDDLE", "Keep moving", (0, 165, 255)`;

const PRESS_COUNT_CODE = `def update_count(state, stage, count):
    if state == "STRAIGHT":
        return "UP", count
    if state == "BENT" and stage == "UP":
        return "DOWN", count + 1      # straight, then back to bent = +1
    if state == "BENT":
        return "DOWN", count
    return stage, count

def draw_counter(frame, count, start):
    mode = "COUNTING" if start else "PAUSED"
    cv2.putText(frame, f"Reps: {count}", (40, 280),
        cv2.FONT_HERSHEY_SIMPLEX, 1.4, (255, 255, 255), 2)
    cv2.putText(frame, mode, (40, 350),
        cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)`;

const CURL_COUNT_CODE = `def update_count(state, stage, count):
    if state == "BENT":
        return "UP", count
    if state == "STRAIGHT" and stage == "UP":
        return "DOWN", count + 1      # bent, then straight = +1
    if state == "STRAIGHT":
        return "DOWN", count
    return stage, count`;

const LOOP_CODE = (title, extra) => `with mp_pose.Pose(
    model_complexity=0,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.7
) as pose:
    while True:
        success, frame = cap.read()
        if not success:
            break
        frame = cv2.flip(frame, 1)
        results = process_frame(pose, frame)
        draw_skeleton(frame, results)
${extra}        cv2.imshow("${title}", frame)
        key = cv2.waitKey(1) & 0xFF
        if key in (ord("q"), ord("Q")):
            break

cap.release()
cv2.destroyAllWindows()
cv2.waitKey(1)`;

export const EFFECTS = [
  {
    id: 1, mode: "camera", lesson: "第 1 堂", short: "開啟鏡頭",
    title: "開啟鏡頭（鏡像畫面）",
    tagline: "用 OpenCV 開啟鏡頭，逐格讀取畫面，再左右反轉成鏡像，好像照鏡一樣。",
    learn: [
      "<code>cv2.VideoCapture(0)</code> 開啟第 0 號鏡頭。",
      "影片其實是很多張相片（frame），<code>while True</code> 迴圈每次讀取一張。",
      "<code>cv2.flip(frame, 1)</code> 左右反轉，舉起右手時畫面也在右邊。",
      "按 <kbd>Q</kbd> 離開迴圈，<code>cap.release()</code> 關閉鏡頭。"
    ],
    tryit: [
      "先觀察橙色手套的位置，再關閉鏡像，看看畫面有甚麼分別。",
      "設為 True 再執行，手套是否回到原位？"
    ],
    params: [],
    snippets: [
      { label: "Step 1：import", code: "import cv2" },
      { label: "Step 2：開鏡頭", code: CAMERA_CODE },
      { label: "Step 3：讀畫面迴圈", code: `while True:
    success, frame = cap.read()
    if not success:
        print("Cannot read frame. Please restart.")
        break
    frame = cv2.flip(frame, 1)
    cv2.imshow("My AI Camera", frame)
    if cv2.waitKey(1) & 0xFF in (ord("q"), ord("Q")):
        break

cap.release()
cv2.destroyAllWindows()
cv2.waitKey(1)` },
    ],
  },
  {
    id: 2, mode: "skeleton", lesson: "第 1 堂", short: "人體骨架",
    title: "人體骨架（33 個關節點）",
    tagline: "MediaPipe Pose 在每張畫面找出 33 個關節點，再用線連起來，成為人體骨架。",
    learn: [
      "MediaPipe 需要 RGB，OpenCV 讀到的是 BGR，所以要用 <code>cv2.cvtColor</code> 轉換。",
      "每個點有 <code>x</code>、<code>y</code>（0 至 1 的比例）和 <code>visibility</code>（有多肯定看見）。",
      "常用編號：11／12 肩膊、13／14 手肘、15／16 手腕、23／24 髖、25／26 膝、27／28 腳踝。",
      "沒有人在鏡頭內時，畫面顯示 <code>Move into view</code>。"
    ],
    tryit: [
      "把 SHOW_IDS 設為 True，找出 11、13、15 在哪裏。",
      "走出鏡頭範圍，看看會否出現 Move into view。"
    ],
    params: [],
    snippets: [
      { label: "Step 1：import", code: `import cv2
import mediapipe as mp
mp_pose = mp.solutions.pose
mp_drawing = mp.solutions.drawing_utils` },
      { label: "Step 2：開鏡頭", code: CAMERA_CODE },
      { label: "Step 3：處理畫面 + 畫骨架", code: PROCESS_CODE },
      { label: "Step 4：主迴圈", code: LOOP_CODE("AI Skeleton", "") },
    ],
  },
  {
    id: 3, mode: "angle", lesson: "第 1 堂", short: "手肘角度",
    title: "手肘角度",
    tagline: "用肩膊（11）、手肘（13）、手腕（15）三個點，計算手肘彎曲了多少度。",
    learn: [
      "三點計角度：以手肘為中心，量度「手肘→肩膊」和「手肘→手腕」兩條線之間的角。",
      "<code>math.atan2</code> 計算方向，<code>math.degrees</code> 轉成度數。",
      "大於 180 度就用 360 減去，確保答案在 0 至 180 之間。",
      "<code>visibility &lt; 0.7</code> 代表不夠清楚，不作計算，避免數字亂跳。"
    ],
    tryit: [
      "伸直左手，角度大約是多少？屈到最盡又是多少？",
      "把手放到身後（visibility 降低），綠線會否消失？"
    ],
    params: [],
    snippets: [
      { label: "Step 1：import（加入 math）", code: SETUP_CODE },
      { label: "Step 2：計角度三件套", code: ANGLE_CODE },
      { label: "Step 3：迴圈內加兩行", code: LOOP_CODE("Elbow Angle", `        points = get_arm_points(
            results, frame.shape[1], frame.shape[0])
        angle = draw_arm_angle(frame, points)
`) },
    ],
  },
  {
    id: 4, mode: "feedback", lesson: "第 1 堂", short: "角度提示",
    title: "角度提示（Bent / Straight）",
    tagline: "用 if / elif 判斷角度：小於或等於 BENT 顯示 Bent，大於或等於 STRAIGHT 顯示 Straight，中間顯示 Keep moving。",
    learn: [
      "兩個門檻數字 <code>BENT</code> 和 <code>STRAIGHT</code> 決定狀態。",
      "每個狀態有自己的文字和顏色（OpenCV 顏色次序是 B, G, R）。",
      "<code>return</code> 一次過交回三樣東西：狀態、文字、顏色。"
    ],
    tryit: [
      "在右邊把 BENT 改成 90，再屈手試試，何時開始變成 Bent？",
      "想一想：如果 BENT 大於 STRAIGHT，會發生甚麼事？"
    ],
    params: [{ key: "BENT", value: 75, min: 10, max: 170 }, { key: "STRAIGHT", value: 160, min: 20, max: 180 }],
    snippets: [
      { label: "Step 1：門檻 + get_feedback", code: FEEDBACK_CODE },
      { label: "Step 2：迴圈內加入", code: `        state, text, color = get_feedback(angle)
        cv2.putText(
            frame, text, (40, 210),
            cv2.FONT_HERSHEY_SIMPLEX, 1.4, color, 2
        )` },
    ],
  },
  {
    id: 5, mode: "press", lesson: "第 1 堂", short: "肩上推舉計數",
    title: "肩上推舉計數",
    tagline: "用 stage 記住上一個階段：手先伸直（UP），再屈回來（BENT）就計 1 下。",
    learn: [
      "<code>stage</code> 記住上一刻是 UP 還是 DOWN，避免同一下計算多次。",
      "推舉門檻：<code>BENT = 75</code>、<code>STRAIGHT = 160</code>。",
      "按 <kbd>C</kbd> 暫停或繼續計數。按「執行及檢查」開始新一組。"
    ],
    tryit: [
      "按「開始計數」，做 5 下推舉，數字正確嗎？",
      "只推一半（不伸直），會否計算？為甚麼？"
    ],
    params: [{ key: "BENT", value: 75, min: 10, max: 170 }, { key: "STRAIGHT", value: 160, min: 20, max: 180 }],
    snippets: [
      { label: "Step 1：開鏡頭時加入變數", code: `start = False
stage = None
count = 0` },
      { label: "Step 2：update_count + draw_counter", code: PRESS_COUNT_CODE },
      { label: "Step 3：迴圈內加入", code: `        if start:
            stage, count = update_count(
                state, stage, count)
        draw_counter(frame, count, start)
        cv2.imshow("Shoulder Press Counter", frame)
        key = cv2.waitKey(1) & 0xFF
        if key in (ord("c"), ord("C")):
            start = not start
            if start:
                count = 0
                stage = None` },
    ],
  },
  {
    id: 6, mode: "curl", lesson: "第 2 堂", short: "啞鈴彎舉",
    title: "啞鈴彎舉計數",
    tagline: "同一套程式，只改門檻和計數方向：先屈起（BENT），再伸直（STRAIGHT）才計 1 下。",
    learn: [
      "彎舉門檻：<code>BENT = 55</code>、<code>STRAIGHT = 150</code>。",
      "與推舉相反：屈起 → <code>UP</code>，伸直回來 → 計 1 下。",
      "重用之前寫好的 function，只改少許就變成新動作。"
    ],
    tryit: [
      "做 3 下彎舉，再與推舉計數比較：哪一刻 +1？",
      "把 STRAIGHT 改小至 120，會否太容易計算？"
    ],
    params: [{ key: "BENT", value: 55, min: 10, max: 170 }, { key: "STRAIGHT", value: 150, min: 20, max: 180 }],
    snippets: [
      { label: "Step 1：改門檻", code: FEEDBACK_CODE },
      { label: "Step 2：改 update_count", code: CURL_COUNT_CODE },
    ],
  },
  {
    id: 7, mode: "posture", lesson: "第 2 堂", short: "姿勢規則與 Good",
    title: "姿勢規則與 Good",
    tagline: "推舉時檢查兩條規則：肩膊要平、前臂要直。完成那一下兩條都正確，才算 Good。",
    learn: [
      "肩膊要平：<code>abs(左肩.y − 右肩.y) ≤ 0.06</code>，不平就畫紅線和綠色參考線。",
      "前臂要直：<code>abs(手肘.x − 手腕.x) ≤ 0.08</code>（左右手都要）。",
      "<code>Reps</code> 是總次數，<code>Good</code> 是姿勢正確的次數；只在完成一下的那一刻判斷。",
      "姿勢不正確會響起警示聲（按 <kbd>S</kbd> 開／關聲音）。"
    ],
    tryit: [
      "留意示範的第三次推舉，看看 Shoulders 會否變成 Adjust。",
      "做 5 下：Reps 和 Good 是否一樣？"
    ],
    params: [{ key: "BENT", value: 75, min: 10, max: 170 }, { key: "STRAIGHT", value: 160, min: 20, max: 180 }, { key: "SHOULDER_GAP", value: 0.06, min: 0.01, max: 0.3, step: 0.01 }, { key: "FOREARM_GAP", value: 0.08, min: 0.01, max: 0.3, step: 0.01 }],
    paramNote: "課堂 Notebook 直接寫 0.06 和 0.08；這裏用名稱，方便你試改。",
    snippets: [
      { label: "Step 1：膊頭要平", code: `def check_shoulders_level(landmarks):
    if not rule_points_clear(landmarks, (11, 12)):
        return None
    difference = abs(
        landmarks[11].y - landmarks[12].y)
    return difference <= {{SHOULDER_GAP}}` },
      { label: "Step 2：前臂要直", code: `def check_forearms_vertical(landmarks):
    if not rule_points_clear(landmarks, (13, 14, 15, 16)):
        return None
    left_gap = abs(landmarks[13].x - landmarks[15].x)
    right_gap = abs(landmarks[14].x - landmarks[16].x)
    if left_gap > {{FOREARM_GAP}} or right_gap > {{FOREARM_GAP}}:
        return False
    return True` },
      { label: "Step 3：合併規則 + 計 Good", code: `def combine_posture(shoulders_ok, forearms_ok):
    if shoulders_ok is None or forearms_ok is None:
        return None
    return shoulders_ok and forearms_ok

def update_good(
        previous_count, count, good, posture_ok):
    if count > previous_count:
        if posture_ok:
            good += 1
    return good` },
    ],
  },
  {
    id: 8, mode: "squat", lesson: "第 3 堂", short: "側身深蹲教練",
    title: "側身深蹲教練（錄影及結果卡）",
    tagline: "側身面向鏡頭，量度髖–膝–腳踝的膝角度：蹲低再站直計 1 下；按你設定的 DEPTH 判斷 Good。",
    learn: [
      "自動選擇較清楚的一隻腳：左腳 (23, 25, 27) 或右腳 (24, 26, 28)，綠色是正在量度的腳。",
      "膝角度 <code>&lt; 100</code> 是蹲低（BENT），<code>&gt; 150</code> 是站直（STRAIGHT）。",
      "記住每一下最低角度。目標規則是動作清晰且最低角度 <code>≤ 70</code> 才算 Good。",
      "<kbd>R</kbd> 錄影、<kbd>P</kbd> 儲存結果卡（只有數字，沒有相片）。"
    ],
    tryit: [
      "看示範或側身站立，完成設定的次數，看看會否出現 Done!。",
      "觀察最低角度是 75° 的一下，深度界線由 80° 改為 70° 後，Good 有甚麼變化？",
      "更改教練名稱，再按「結果卡」下載。"
    ],
    params: [{ key: "BENT", value: 100, min: 30, max: 170 }, { key: "STRAIGHT", value: 150, min: 60, max: 180 }, { key: "DEPTH", value: 70, min: 20, max: 160 }, { key: "TARGET_REPS", value: 5, min: 1, max: 99 }],
    paramNote: "DEPTH 對應 check_depth 內的 70。",
    snippets: [
      { label: "Step 1：揀腳", code: `LEGS = {"left": (23, 25, 27),
        "right": (24, 26, 28)}

def choose_leg(landmarks, previous_side):
    eligible = [side for side, ids in LEGS.items()
                if clear_leg(landmarks, ids)]
    if previous_side in eligible:
        return previous_side
    if not eligible:
        return None
    def score(side):
        ids = LEGS[side]
        return sum(landmarks[i].visibility for i in ids)
    return max(eligible, key=score)` },
      { label: "Step 2：狀態 + 計數", code: `BENT = {{BENT}}
STRAIGHT = {{STRAIGHT}}
def get_feedback(angle):
    if not valid_angle(angle):
        return "UNKNOWN", "Not clear", (160, 160, 160)
    if angle < BENT:
        return "BENT", "Stand up", (255, 255, 0)
    if angle > STRAIGHT:
        return "STRAIGHT", "Stand tall", (0, 255, 0)
    return "MIDDLE", "Keep moving", (0, 165, 255)

def update_count(state, stage, count):
    if state == "BENT":
        return "DOWN", count
    if state == "STRAIGHT" and stage == "DOWN":
        return "UP", count + 1
    if state == "STRAIGHT":
        return "UP", count
    return stage, count` },
      { label: "Step 3：深度 + Good + 目標", code: `def check_depth(angle):
    if not valid_angle(angle):
        return None
    return angle <= {{DEPTH}}

def remember_depth(angle, minimum):
    if not valid_angle(angle):
        return minimum
    if minimum is None:
        return angle
    return min(minimum, angle)

def update_good(previous_count, count, good,
                minimum, cycle_clear):
    if count > previous_count:
        if cycle_clear and check_depth(minimum) is True:
            good += 1
    return good

TARGET_REPS = {{TARGET_REPS}}
def goal_message(count):
    if count >= TARGET_REPS:
        return "Done!"
    return "Keep going"` },
      { label: "Step 4：錄影（延伸）", code: `COACH_NAME = "My Squat Coach"

def recording_path():
    folder = Path("recordings")
    folder.mkdir(exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    prefix = coach_name().replace(" ", "_")
    path = folder / f"{prefix}_{stamp}.avi"
    return path

def start_recording(frame):
    path = recording_path()
    height, width = frame.shape[:2]
    writer = create_video_writer(path, (width, height))
    return writer, path

def write_recording(writer, frame):
    if writer is not None:
        writer.write(frame)

def stop_recording(writer):
    if writer is not None:
        writer.release()
    return None` },
    ],
  },
];
