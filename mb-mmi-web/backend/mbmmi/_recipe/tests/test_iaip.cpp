#include <catch2/catch_approx.hpp>
#include <catch2/catch_test_macros.hpp>

#include "iaip.h"

TEST_CASE("Parse ia_scan_params", "[IAIP]") {
  using namespace std::literals;

  const auto& [scan] = mb::iaip::parse(
      std::istringstream("ia_scan_params            : 0.0, Slowx4, 1, "
                         "2.0, 12.224, 10.600, 0.22, 0.19, 1, 0.985, 0.990\n"));

  CHECK(scan.scan_mode.data() == "Slowx4"sv);
  CHECK(scan.frame == 1);
  CHECK(scan.nm_per_pixel == Catch::Approx(2.0).epsilon(1e-9));
  CHECK(scan.sfov_width_nm == Catch::Approx(12224.0).epsilon(1e-9));
  CHECK(scan.sfov_height_nm == Catch::Approx(10600.0).epsilon(1e-9));
}
