#!/usr/bin/env python3
"""Drive an interactive command through a controlling pty for installer tests.

Usage: pty_install.py OUTPUT COMMAND PROMPT|VALUE|HIDDEN ...

Responses are sent only after their prompt appears. For HIDDEN=1 responses,
terminal echo is disabled before the value is sent, so the transcript contains
the prompt but not the secret.

The child is placed in a fresh session with the pty as its controlling
terminal, so /dev/tty inside the child resolves to this pty even when the
parent already has a controlling terminal (e.g. under opencode/script).
"""

import os
import select
import sys
import termios

if len(sys.argv) < 3:
    raise SystemExit("usage: pty_install.py OUTPUT COMMAND [PROMPT|VALUE|HIDDEN] ...")

out_path, command = sys.argv[1], sys.argv[2]
responses = []
for item in sys.argv[3:]:
    parts = item.split("\x1f")
    if len(parts) != 3:
        raise SystemExit("bad response: " + item)
    responses.append((parts[0].encode(), (parts[1] + "\n").encode(), parts[2] == "1"))

master, slave = os.openpty()
pid = os.fork()
if pid == 0:
    try:
        os.setsid()
    except OSError:
        pass
    # Opening a terminal device without O_NOCTTY after setsid makes it the
    # controlling terminal of this new session, so /dev/tty resolves here.
    fd = os.open(os.ttyname(slave), os.O_RDWR)
    os.dup2(fd, 0)
    os.dup2(fd, 1)
    os.dup2(fd, 2)
    if fd > 2:
        os.close(fd)
    os.close(slave)
    os.execvp("bash", ["bash", "-c", command])
os.close(slave)


def drain(seconds):
    """Copy any available pty output to the transcript. Return False on EOF."""
    ready, _, _ = select.select([master], [], [], seconds)
    if not ready:
        return True
    try:
        chunk = os.read(master, 65536)
    except OSError:
        return False
    if not chunk:
        return False
    transcript.write(chunk)
    transcript.flush()

    # Respond once each expected prompt is visible.
    for index, (prompt, value, hidden) in enumerate(list(responses)):
        if prompt in chunk:
            if hidden:
                attrs = termios.tcgetattr(master)
                attrs[3] &= ~termios.ECHO
                termios.tcsetattr(master, termios.TCSANOW, attrs)
            os.write(master, value)
            del responses[index]
            break
    return True


with open(out_path, "wb") as transcript:
    while True:
        if not drain(0.2):
            break
        waited, status = os.waitpid(pid, os.WNOHANG)
        if waited == pid:
            while drain(0.2):
                pass
            raise SystemExit(os.waitstatus_to_exitcode(status))

os.close(master)
raise SystemExit(1)
