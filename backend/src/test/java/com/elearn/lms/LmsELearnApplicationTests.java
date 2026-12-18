package com.elearn.lms;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@org.springframework.test.context.ActiveProfiles("test")
@SpringBootTest
class LmsELearnApplicationTests {
	@org.springframework.beans.factory.annotation.Autowired
	org.springframework.context.ApplicationContext context;

	@Test
	void contextLoads() {
		org.assertj.core.api.Assertions.assertThat(context.getBeansOfType(com.elearn.lms.config.DemoDataSeeder.class)).isEmpty();
	}

}
