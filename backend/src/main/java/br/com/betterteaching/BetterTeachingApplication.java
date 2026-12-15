package br.com.betterteaching;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class BetterTeachingApplication {
    public static void main(String[] args) {
        if (args.length == 1 && "migrate".equals(args[0])) {
            br.com.betterteaching.access.DatabaseSetup.migrate();
            return;
        }
        SpringApplication.run(BetterTeachingApplication.class, args);
    }
}
