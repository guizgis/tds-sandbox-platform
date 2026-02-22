package tds.sandbox.admission

default allow = false

# 规则 1: DEV 环境禁止访问 Tier 3 数据
deny[msg] {
    input.request.type == "DEV"
    input.request.dataset_tier == "tier3"
    msg := "DEV sandbox cannot access Tier 3 sensitive data"
}

# 规则 2: RUN 环境必须有授权的 Algorithm Hash
deny[msg] {
    input.request.type == "RUN"
    not input.request.algorithm_hash
    msg := "RUN sandbox must provide an algorithm hash"
}

# 默认允许: 如果没有 deny 规则命中
allow {
    count(deny) == 0
}

# 返回脱敏义务
obligations["mask_phone"] {
    allow
    input.request.dataset_contains_pii == true
}
