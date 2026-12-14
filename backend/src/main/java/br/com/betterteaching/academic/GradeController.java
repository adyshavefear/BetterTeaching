package br.com.betterteaching.academic;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
class GradeController {
    record Request(List<BigDecimal> notas, BigDecimal meta) {}

    @PostMapping("/api/v1/medias/simular")
    GradeProjection simulate(@RequestBody Request request) {
        try {
            return GradeProjection.calculate(request.notas(), request.meta());
        } catch (IllegalArgumentException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }
}
