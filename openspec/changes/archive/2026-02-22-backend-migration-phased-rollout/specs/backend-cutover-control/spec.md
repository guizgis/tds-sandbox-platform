## ADDED Requirements

### Requirement: Dual-Stack Cutover Must Be Reversible
Traffic cutover between Python and Java backends SHALL support immediate rollback based on predefined triggers.

#### Scenario: Rollback trigger reached
- **WHEN** error rate or auth failure exceeds rollback threshold during cutover
- **THEN** traffic MUST revert to previous stable stack within defined recovery time objective

### Requirement: Cross-Stack Contract Diff Must Be Reported
The release pipeline SHALL generate contract diff reports for key endpoints before cutover approval.

#### Scenario: Contract diff contains breaking change
- **WHEN** diff report detects unapproved response or error-model breaking changes
- **THEN** cutover approval MUST be denied until exceptions are explicitly accepted
