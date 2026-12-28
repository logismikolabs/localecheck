# Security Policy

## Supported versions

Only the latest release receives security fixes.

| Version | Supported |
| --- | --- |
| 0.1.0 | Yes |
| < 0.1.0 | No |

## Reporting a vulnerability

Please **do not** open a public issue for security problems. Use
[GitHub private vulnerability reporting](https://github.com/logismikolabs/localecheck/security/advisories/new),
or email logismikolabs@gmail.com if you cannot use GitHub reporting.
You get an acknowledgement, and fixes are coordinated before any
public disclosure.

## Scope notes

`localecheck` reads locale JSON catalogs and source files you point it
at, and writes pseudo catalogs and reports only where you ask. Reports
are welcome for issues such as path handling in output files, runaway CPU
or memory from hostile inputs, and crashes triggered by malformed JSON.

Out of scope: vulnerabilities in Node.js itself, and the accuracy of
translations you are checking.
