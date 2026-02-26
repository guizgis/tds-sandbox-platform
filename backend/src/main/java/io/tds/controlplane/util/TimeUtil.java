package io.tds.controlplane.util;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class TimeUtil {
    private static final ZoneId ZONE_ASIA_SHANGHAI = ZoneId.of("Asia/Shanghai");

    private TimeUtil() {}

    public static String nowIsoOffset() {
        return OffsetDateTime.now(ZONE_ASIA_SHANGHAI).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
    }
}
