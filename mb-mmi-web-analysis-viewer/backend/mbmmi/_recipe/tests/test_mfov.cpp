#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include <mfov.h>

TEST_CASE("Parse ia_coodinate", "[mFOV]") {
  const auto& location = mb::mfov::Location::parse(
      std::istringstream("ia_coodinate              : 2, 1, "
                         "5000000.0, 5100000.0, 5200000.0, 5300000.0\n"));
  const auto& areas = location.areas();

  REQUIRE(areas.size() == 1);

  const auto& seqs = areas.at(1);

  REQUIRE(seqs.size() == 1);

  const auto& [seq_no, area_no, lower_left, upper_right] = seqs[0];

  CHECK(seq_no == 2);
  CHECK(area_no == 1);
  CHECK(lower_left.x_nm == Catch::Approx(5000000.0).epsilon(1e-9));
  CHECK(lower_left.y_nm == Catch::Approx(5100000.0).epsilon(1e-9));
  CHECK(upper_right.x_nm == Catch::Approx(5200000.0).epsilon(1e-9));
  CHECK(upper_right.y_nm == Catch::Approx(5300000.0).epsilon(1e-9));
}
