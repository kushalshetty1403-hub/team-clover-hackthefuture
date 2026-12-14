from flask import Flask, jsonify, request, render_template, send_file
from flask_cors import CORS
from datetime import datetime
import io
from scanner import (
    run_full_scan,
    kill_process_by_pid,
)
from scanner import run_full_scan, kill_process_by_pid

app = Flask(__name__)
CORS(app)  # Allows Member B to test from any local port

# Keeps track of actions taken during this session for the 1930 report
action_log = []


def format_security_status(value):
    if value is True:
        return "ENABLED"
    if value is False:
        return "DISABLED"
    return "UNKNOWN - COULD NOT VERIFY"


@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/scan", methods=["GET"])
def api_scan():
    result = run_full_scan()
    return jsonify(result)


@app.route("/api/kill", methods=["POST"])
def api_kill():

    data = request.get_json(silent=True) or {}
    pid = data.get("pid")

    if pid is None:
        return jsonify({
            "success": False,
            "message": "Missing PID."
        }), 400

    success, message = kill_process_by_pid(pid)

    if success:
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        action_log.append(f"[{timestamp}] {message}")

    return jsonify({
        "success": success,
        "message": message
    })

@app.route("/api/report", methods=["GET"])
def api_report():
    """Generates a downloadable 1930 / cybercrime.gov.in incident summary."""
    scan = run_full_scan()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S IST")

    lines = [
        "==================================================",
        "  POST-SCAM INCIDENT & CONTAINMENT REPORT (1930)  ",
        "==================================================",
        f"Generated At       : {now}",
        f"Current Risk Level : {scan['risk_level']} ({scan['risk_score']}/100)",
        f"Windows Defender   : {format_security_status(scan['security_status']['defender_enabled'])}",
        f"Windows Firewall   : {format_security_status(scan['security_status']['firewall_enabled'])}",
        "",
        "--- ACTIVE REMOTE ACCESS TOOLS DETECTED ---"
    ]

    if scan["remote_tools"]:
        for t in scan["remote_tools"]:
            lines.append(f"- {t['name']} (PID: {t['pid']}, Status: {t['status']})")
    else:
        lines.append("- None currently running.")

    lines.append("")
    lines.append("--- STARTUP PERSISTENCE ENTRIES ---")
    if scan["startup_threats"]:
        for s in scan["startup_threats"]:
            lines.append(f"- {s['name']} ({s['location']})")
    else:
        lines.append("- None detected.")

    lines.append("")
    lines.append("--- CONTAINMENT ACTIONS TAKEN ---")
    if action_log:
        lines.extend(action_log)
    else:
        lines.append("- No processes terminated yet.")

    lines.extend([
        "",
        "--- NEXT STEPS FOR VICTIM / FAMILY ---",
        "1. Call National Cybercrime Helpline: 1930 immediately if money was lost.",
        "2. File a formal complaint at https://cybercrime.gov.in and attach this log.",
        "3. Revoke all active Google, Microsoft, WhatsApp, and Banking sessions.",
        "=================================================="
    ])

    report_bytes = io.BytesIO("\n".join(lines).encode("utf-8"))
    filename = f"Cybercrime_1930_Report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    return send_file(report_bytes, as_attachment=True, download_name=filename, mimetype="text/plain")
@app.route("/report/print", methods=["GET"])
def print_report():
    """Renders a clean, printable 1930 Cybercrime Incident Report."""
    scan = run_full_scan()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S IST")

    tools_html = "".join(
        f"<li><strong>{t['name']}</strong> (PID: {t['pid']}) — {t['plain_english']}</li>"
        for t in scan["remote_tools"]
    ) or "<li>None currently running.</li>"

    startup_html = "".join(
        f"<li><strong>{s['name']}</strong> ({s['location']})</li>"
        for s in scan["startup_threats"]
    ) or "<li>None detected.</li>"

    actions_html = "".join(
        f"<li>{a}</li>" for a in action_log
    ) or "<li>No processes terminated yet.</li>"

    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <title>1930 Cybercrime Incident Report</title>
        <style>
            body {{ font-family: Arial, sans-serif; max-width: 750px; margin: 40px auto; color: #111; line-height: 1.6; }}
            .header {{ border-bottom: 3px solid #b91c1c; padding-bottom: 10px; margin-bottom: 20px; }}
            .badge {{ display: inline-block; padding: 4px 10px; background: #fee2e2; color: #b91c1c; font-weight: bold; border-radius: 4px; }}
            .btn {{ padding: 10px 18px; background: #1d4ed8; color: #fff; border: none; border-radius: 6px; cursor: pointer; font-size: 15px; }}
            @media print {{ .no-print {{ display: none; }} }}
        </style>
    </head>
    <body>
        <div class="no-print" style="margin-bottom: 20px;">
            <button class="btn" onclick="window.print()">Print / Save as PDF</button>
        </div>
        <div class="header">
            <h2>POST-SCAM INCIDENT & CONTAINMENT REPORT (1930)</h2>
            <p><strong>Generated:</strong> {now} | <strong>Risk Level:</strong> <span class="badge">{scan['risk_level']} ({scan['risk_score']}/100)</span></p>
        </div>
        <h3>1. System Security Status</h3>
        <ul>
            <li><strong>Windows Defender:</strong> {format_security_status(scan['security_status']['defender_enabled'])}</li>
            <li><strong>Windows Firewall:</strong> {format_security_status(scan['security_status']['firewall_enabled'])}</li>
        </ul>
        <h3>2. Active Remote-Access Tools Detected</h3>
        <ul>{tools_html}</ul>
        <h3>3. Startup Persistence Entries</h3>
        <ul>{startup_html}</ul>
        <h3>4. Containment Actions Taken</h3>
        <ul>{actions_html}</ul>
        <h3>5. Official Next Steps</h3>
        <ol>
            <li>Call the National Cybercrime Helpline <strong>1930</strong> immediately if financial loss occurred.</li>
            <li>Attach this PDF to a formal complaint at <strong>https://cybercrime.gov.in</strong>.</li>
            <li>Sign out of all active Google, Microsoft, WhatsApp, and banking sessions.</li>
        </ol>
    </body>
    </html>
    """
    return html
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
