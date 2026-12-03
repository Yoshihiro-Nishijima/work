#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "idp.h"

TEST_CASE("Parse msr_point", "[IDP]") {
  const auto& idp = mb::idp::IDP::parse(
      std::istringstream("no_of_mp   : 1\n"
                         "msr_point  :      1 :   7,   8,  "
                         "10000000,  11000000,    2,    1,   -1, "
                         "0, 0,  10000000,  10000000, 0,          0,       "
                         "   0,    1,    1, 0, 10000000.0, 10000000.0\n"));
  const auto& msr_points = idp.msr_points();

  CHECK(msr_points.capacity() == 1);
  REQUIRE(msr_points.size() == 1);

  const auto [seq_no, area_no, chip, coord] = msr_points.front();

  CHECK(seq_no == 1);
  CHECK(area_no == 2);
  CHECK(chip.x == 7);
  CHECK(chip.y == 8);
  CHECK(coord.x_nm == Catch::Approx(10000000.0).epsilon(1e-9));
  CHECK(coord.y_nm == Catch::Approx(11000000.0).epsilon(1e-9));
}
