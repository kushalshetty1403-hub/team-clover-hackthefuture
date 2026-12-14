import psutil
import subprocess
import winreg

# Known remote-access tools abused in tech-support scams
REMOTE_TOOLS = {
    "anydesk.exe": "AnyDesk",
    "teamviewer.exe": "TeamViewer",
    "rustdesk.exe": "RustDesk",
    "ultraviewer.exe": "UltraViewer",
    "quickassist.exe": "Windows Quick Assist",
    "supremo.exe": "Supremo",
    "ammyy.exe": "Ammyy Admin",
    "logmein.exe": "LogMeIn",
    "splashtop.exe": "Splashtop",
    "parsec.exe": "Parsec",
}

def scan_remote_processes():
    """Detects known remote-access tools running on the PC."""
    found = []
    for proc in psutil.process_iter(["pid", "name", "status"]):
        try:
            process_name = (proc.info["name"] or "").lower()
            tool_name = REMOTE_TOOLS.get(process_name)
            if tool_name:
                found.append({
                    "name": tool_name,
                    "pid": proc.info["pid"],
                    "status": proc.info["status"],
                    "plain_english": (
                        f"{tool_name} is currently running. "
                        "Verify whether you recognize and authorized it."
                    ),
                })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    return found

def scan_startup_persistence():
    """Checks Windows Registry Run keys for auto-launching remote tools."""
    threats = []
    reg_paths = [
        (winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Run", "HKCU\\Run"),
        (winreg.HKEY_LOCAL_MACHINE, r"Software\Microsoft\Windows\CurrentVersion\Run", "HKLM\\Run"),
    ]
    for hive, path, label in reg_paths:
        try:
            with winreg.OpenKey(hive, path) as key:
                i = 0
                while True:
                    try:
                        val_name, val_data, _ = winreg.EnumValue(key, i)
                        combined = f"{val_name} {val_data}".lower()
                        if any(tool in combined for tool in REMOTE_TOOLS):
                            threats.append({
                                "name": val_name,
                                "location": label,
                                "plain_english": f"{val_name} is set to start automatically every time this PC turns on."
                            })
                        i += 1
                    except OSError:
                        break
        except OSError:
            continue
    return threats


def check_windows_security():

    security_status = {
        "defender_enabled": None,
        "firewall_enabled": None
    }

    try:
        def_out = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "(Get-MpComputerStatus).RealTimeProtectionEnabled"
            ],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=5
        ).strip().lower()

        if def_out == "true":
            security_status["defender_enabled"] = True
        elif def_out == "false":
            security_status["defender_enabled"] = False

    except Exception:
        pass

    try:
        fw_out = subprocess.check_output(
            [
                "powershell",
                "-NoProfile",
                "-Command",
                "(Get-NetFirewallProfile | Where-Object {$_.Enabled -eq $true}).Count"
            ],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=5
        ).strip()

        enabled_profiles = int(fw_out)

        security_status["firewall_enabled"] = enabled_profiles == 3

    except Exception:
        pass

    return security_status


def run_full_scan():
    """Runs all checks and computes the system's risk score."""
    remote_tools = scan_remote_processes()
    startup_threats = scan_startup_persistence()
    security_status = check_windows_security()

    score = 0
    reasons = []

    if remote_tools:
        score += 50
        reasons.append("Remote-access software detected.")

    if startup_threats:
        score += 20
        reasons.append("Remote-access software found in startup entries.")

    if security_status["defender_enabled"] is False:
        score += 20
        reasons.append("Windows Defender real-time protection is disabled.")

    if security_status["firewall_enabled"] is False:
        score += 10
        reasons.append("Not all Windows Firewall profiles are enabled.")

    score = min(100, score)

    if score >= 60:
        risk_level = "HIGH"
    elif score >= 25:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {
        "risk_score": score,
        "risk_level": risk_level,
        "reasons": reasons,
        "remote_tools": remote_tools,
        "startup_threats": startup_threats,
        "security_status": security_status,
    }


def kill_process_by_pid(pid):
    """Terminates one explicitly selected process."""

    try:
        pid = int(pid)

        if pid <= 0:
            return False, "Invalid process ID."

        proc = psutil.Process(pid)

        proc_name = proc.name()

        proc.terminate()
        proc.wait(timeout=3)

        return True, f"Successfully terminated {proc_name} (PID {pid})."

    except ValueError:
        return False, "PID must be a valid positive integer."

    except psutil.NoSuchProcess:
        return False, "Process already closed."

    except psutil.AccessDenied:
        return False, "Permission denied. Administrator privileges may be required."

    except psutil.TimeoutExpired:
        return False, "Process did not terminate within the expected time."

    except Exception as e:
        return False, f"Termination failed: {str(e)}"

