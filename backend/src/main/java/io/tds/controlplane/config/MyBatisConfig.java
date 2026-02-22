package io.tds.controlplane.config;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.context.annotation.Configuration;

@Configuration
@MapperScan("io.tds.controlplane.mapper")
public class MyBatisConfig {
}
