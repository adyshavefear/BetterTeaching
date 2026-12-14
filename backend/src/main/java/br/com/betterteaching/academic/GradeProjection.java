package br.com.betterteaching.academic;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

public record GradeProjection(BigDecimal media, BigDecimal necessaria, int pendentes) {
    private static boolean valid(BigDecimal value) {
        return value != null && value.signum() >= 0 && value.compareTo(BigDecimal.TEN) <= 0
                && value.stripTrailingZeros().scale() <= 1;
    }

    public static GradeProjection calculate(List<BigDecimal> grades, BigDecimal target) {
        if (grades == null || grades.size() != 4 || !valid(target) || target.signum() == 0)
            throw new IllegalArgumentException();
        BigDecimal total = BigDecimal.ZERO;
        int count = 0;
        for (BigDecimal grade : grades) {
            if (grade == null) continue;
            if (!valid(grade)) throw new IllegalArgumentException();
            total = total.add(grade);
            count++;
        }
        BigDecimal mean = count == 0 ? null :
                total.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);
        BigDecimal required = count == 4 ? null :
                target.multiply(BigDecimal.valueOf(4)).subtract(total).max(BigDecimal.ZERO)
                        .divide(BigDecimal.valueOf(4-count), 1, RoundingMode.CEILING);
        return new GradeProjection(mean, required, 4-count);
    }
}
