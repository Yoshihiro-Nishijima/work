#include <catch2/catch_test_macros.hpp>

#include "idw.h"

TEST_CASE("Parse wafer_size", "[IDW]") {
  const auto& idw =
      mb::idw::IDW::parse(std::istringstream("wafer_size  : 150000000\n"));

  CHECK(idw.wafer_size_nm == 150000000);
}

TEST_CASE("Parse chip_array", "[IDW]") {
  const auto& idw =
      mb::idw::IDW::parse(std::istringstream("chip_array  : 15,14\n"));

  CHECK(idw.chip_array.x == 15);
  CHECK(idw.chip_array.y == 14);
}

TEST_CASE("Parse chip_pitch", "[IDW]") {
  const auto& idw = mb::idw::IDW::parse(
      std::istringstream("chip_pitch  : 21000000,20000000\n"));

  CHECK(idw.chip_pitch.x_nm == 21000000);
  CHECK(idw.chip_pitch.y_nm == 20000000);
}

TEST_CASE("Parse map_offset", "[IDW]") {
  const auto& idw =
      mb::idw::IDW::parse(std::istringstream("map_offset  : 2000,-3000\n"));

  CHECK(idw.map_offset.x_nm == 2000);
  CHECK(idw.map_offset.y_nm == -3000);
}

TEST_CASE("Parse map_origin", "[IDW]") {
  const auto& idw =
      mb::idw::IDW::parse(std::istringstream("map_origin  : -1,-2\n"));

  CHECK(idw.map_origin.x == -1);
  CHECK(idw.map_origin.y == -2);
}

TEST_CASE("Parse chip_exist", "[IDW]") {
  const auto& idw = mb::idw::IDW::parse(
      std::istringstream("chip_array  : 15,15\n"
                         "chip_exist  :  14 : 000111111111000 #0\n"));

  REQUIRE(idw.chip_existences().size() == 15);
  CHECK(idw.chip_existences()[14] == "000111111111000");
  CHECK(idw.chip_existences()[0] == "000000000000000");
}
