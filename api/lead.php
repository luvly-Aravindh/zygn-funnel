<?php
/**
 * Zygn audit-flow lead capture endpoint.  v6
 *
 * Built on the exact shape that is proven to work on this host
 * (same recipe as the working Aantarika endpoint):
 *   form encoded POST in, plain text mail() out.
 *
 * No SMTP. No multipart. No mb_* calls. No sendmail -f flag. Those are the
 * four things that made earlier versions fail here.
 *
 * The audit page posts application/x-www-form-urlencoded (see pushWebhook
 * in src/audit/app.js). A JSON body still works as a fallback.
 *
 * Segments that arrive: started, abandoned, qualified, too_small, not_fit.
 * Every email lists all nine audit answers, answered or "(not answered)",
 * so nothing submitted is ever invisible.
 *
 * Diagnostics in a browser:
 *   api/lead.php?testmail=getnos77   sends a real test email
 *   api/lead.php?log=getnos77        last 25 requests this file received
 *
 * Deploy at: https://getnos.io/zygn-funnel/api/lead.php
 */

header("Content-Type: application/json; charset=utf-8");
header("X-Content-Type-Options: nosniff");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

// --- CONFIG -------------------------------------------------------------------
$MAIL_TO   = "sriethiraj@getnos.io";   // add more with a comma: "a@x.io, b@x.io"
$MAIL_FROM = "hello@getnos.io";        // must be a real mailbox on the sending domain

$STORE_LEADS = true;   // append a JSONL backup next to this file
// ------------------------------------------------------------------------------

// --- REQUEST LOG ----------------------------------------------------------------
function rlog($entry) {
    $f = __DIR__ . "/.ht_requests.log";
    if (@filesize($f) > 500000) { @unlink($f); }
    $entry["at"] = date("d-m-Y h:i A");
    @file_put_contents($f, json_encode($entry, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
}
if (!file_exists(__DIR__ . "/.htaccess")) {
    @file_put_contents(__DIR__ . "/.htaccess",
        "<FilesMatch \"\\.(log|txt|jsonl)$\">\nRequire all denied\n</FilesMatch>\n");
}

date_default_timezone_set("Asia/Kolkata");

if (isset($_GET["log"]) && $_GET["log"] === "getnos77") {
    $f = __DIR__ . "/.ht_requests.log";
    $lines = file_exists($f) ? file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [];
    $last = array_slice($lines, -25);
    header("Content-Type: text/plain; charset=utf-8");
    echo "Last " . count($last) . " requests this file received (newest last):\n\n";
    echo count($last) ? implode("\n", $last) : "Nothing has reached this file yet.";
    exit;
}

if (isset($_GET["testmail"]) && $_GET["testmail"] === "getnos77") {
    $headers  = "From: $MAIL_FROM\r\n";
    $headers .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body = "Zygn lead notifications test.\n\nIf this landed in your inbox, live leads will too.\nSent: " . date("d-m-Y h:i A") . "\n";
    $ok = mail($MAIL_TO, "[TEST] Zygn lead notifications", $body, $headers);
    rlog(["testmail" => true, "mailed" => (bool) $ok]);
    echo json_encode(["status" => $ok ? "success" : "error", "mailed" => (bool) $ok, "to" => $MAIL_TO]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") { http_response_code(204); exit; }

rlog(["method" => $_SERVER["REQUEST_METHOD"], "from" => $_SERVER["REMOTE_ADDR"] ?? ""]);

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode(["status" => "error", "message" => "Invalid request"]);
    exit;
}

// --- INPUTS -------------------------------------------------------------------
// Form encoded is the primary path. A JSON body still works as a fallback.
$in = $_POST;
if (empty($in)) {
    $decoded = json_decode(file_get_contents("php://input"), true);
    if (is_array($decoded)) { $in = $decoded; }
}

function field($in, $keys) {
    foreach ($keys as $k) {
        if (isset($in[$k]) && is_scalar($in[$k]) && trim((string) $in[$k]) !== '') {
            return trim((string) $in[$k]);
        }
    }
    return '';
}

$name    = field($in, ['name', 'full_name']);
$email   = field($in, ['email']);
$phone   = preg_replace('/\D/', '', field($in, ['phone', 'whatsapp']));
$segment = field($in, ['segment']);
$score   = field($in, ['score']);

// The nine audit answers, in question order.
$answers = [
    "Studio type"     => field($in, ['type']),
    "Role"            => field($in, ['role']),
    "Live projects"   => field($in, ['projects']),
    "Team size"       => field($in, ['team']),
    "Tools today"     => field($in, ['tools']),
    "Biggest leak"    => field($in, ['leak']),
    "Hours lost"      => field($in, ['hours']),
    "Timeline"        => field($in, ['timeline']),
    "City"            => field($in, ['city']),
];
// ------------------------------------------------------------------------------

// --- VALIDATE -----------------------------------------------------------------
if ($name === '' || strlen($name) < 2) {
    echo json_encode(["status" => "error", "message" => "Enter your full name"]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["status" => "error", "message" => "Invalid email"]);
    exit;
}

// Strip CR and LF so a submitted value cannot inject extra mail headers.
$email = str_replace(["\r", "\n"], '', $email);
$name  = str_replace(["\r", "\n"], '', $name);
// The Zygn form has no phone input today, so phone is optional. If a phone
// field is ever added, its digits are captured and shown as they arrive.
// ------------------------------------------------------------------------------

// --- EMAIL --------------------------------------------------------------------
$at = date("d-m-Y h:i A");

$answeredCount = 0;
foreach ($answers as $v) { if ($v !== '') { $answeredCount++; } }

switch ($segment) {
    case 'started':
        $MAIL_SUBJECT = "Zygn Partial Lead (audit started) - " . $name;
        $lede = "Name and email captured, questions not answered yet. If no completed-audit email follows, they left mid-quiz.";
        break;
    case 'abandoned':
        $MAIL_SUBJECT = "Zygn Lead abandoned mid-audit - " . $name;
        $lede = "Left before finishing. Everything they answered is below.";
        break;
    case 'qualified':
        $MAIL_SUBJECT = "New Zygn Demo Lead - " . $name . ($score !== '' ? " | score " . $score : "");
        $lede = "Qualified and shown the demo booking calendar. Follow up if no booking lands.";
        break;
    case 'too_small':
        $MAIL_SUBJECT = "Zygn Lead (send the Playbook) - " . $name;
        $lede = "Disqualified by size. Email this lead The Lean Studio Playbook.";
        break;
    case 'not_fit':
        $MAIL_SUBJECT = "Zygn Lead (not a fit) - " . $name;
        $lede = "Outside the audience. Kept for the list.";
        break;
    default:
        $MAIL_SUBJECT = "New Zygn Lead - " . $name;
        $lede = "";
}

$msg  = ($lede !== '' ? $lede . "\n\n" : "New Zygn lead\n\n");
$msg .= "Name:     $name\n";
$msg .= "Email:    $email\n";
if ($phone !== '')   { $msg .= "Phone:    $phone\n"; }
if ($segment !== '') { $msg .= "Stage:    $segment\n"; }
if ($score !== '')   { $msg .= "Score:    $score\n"; }
$msg .= "Answered: $answeredCount of " . count($answers) . "\n\n";
foreach ($answers as $label => $v) {
    $msg .= str_pad($label . ":", 15) . ($v !== '' ? $v : "(not answered)") . "\n";
}
$msg .= "\nTime:     $at\n";

$headers  = "From: $MAIL_FROM\r\n";
$headers .= "Reply-To: $email\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

$mailSent = mail($MAIL_TO, $MAIL_SUBJECT, $msg, $headers);
// ------------------------------------------------------------------------------

// --- BACKUP STORE -------------------------------------------------------------
// Mail fails sometimes. A lead never should.
if ($STORE_LEADS) {
    $storeDir = __DIR__ . '/_leads';
    if (!is_dir($storeDir)) {
        @mkdir($storeDir, 0775, true);
        @file_put_contents($storeDir . '/.htaccess', "Require all denied\nDeny from all\n");
        @file_put_contents($storeDir . '/index.html', '');
    }
    $record = array_merge([
        "name" => $name, "email" => $email, "phone" => $phone,
        "segment" => $segment, "score" => $score,
    ], array_change_key_case(array_combine(
        array_map(fn ($k) => strtolower(str_replace(' ', '_', $k)), array_keys($answers)),
        array_values($answers)
    )), [
        "mail_sent" => $mailSent ? "yes" : "no",
        "ip" => $_SERVER['REMOTE_ADDR'] ?? '',
        "at" => date("c"),
    ]);
    @file_put_contents(
        $storeDir . '/leads-' . date('Y-m') . '.jsonl',
        json_encode($record, JSON_UNESCAPED_UNICODE) . "\n",
        FILE_APPEND | LOCK_EX
    );
}
// ------------------------------------------------------------------------------

rlog(["lead" => $email, "segment" => ($segment !== '' ? $segment : "unknown"), "answered" => $answeredCount, "mailed" => (bool) $mailSent]);

echo json_encode([
    "status"  => $mailSent ? "success" : "error",
    "message" => $mailSent ? "Submitted" : "Mail failed"
]);
exit;
