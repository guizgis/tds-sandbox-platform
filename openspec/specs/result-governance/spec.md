## Purpose
Define requirements for result governance.

## Requirements
### Requirement: Automated Result Scanning
The system SHALL automatically scan submitted results for sensitive information (e.g., PII, raw identifiers) before they can be exported.

#### Scenario: Sensitive data detection
- **WHEN** a result file contains a column matching a forbidden regex (e.g., Credit Card)
- **THEN** the system SHALL flag the result as "REJECTED" and notify the auditor

### Requirement: Multi-level Review Workflow
The system SHALL support a configurable review workflow (e.g., automatic scan followed by manual approval).

#### Scenario: Approval flow
- **WHEN** a result passes automatic scans
- **THEN** it transitions to "UNDER_REVIEW" for manual sign-off by an authorized auditor

### Requirement: Result Watermarking
The system SHALL inject unique, non-visible watermarks into exported data files and models for leakage tracking.

#### Scenario: Watermark injection
- **WHEN** a result is approved for export
- **THEN** the platform SHALL apply a digital watermark before releasing the download link
