#include <ranges>
#include <set>

#include <nanobind/nanobind.h>
#include <nanobind/stl/bind_map.h>
#include <nanobind/stl/filesystem.h>
#include <nanobind/stl/string.h>
#include <nanobind/stl/string_view.h>

#include "recipe.h"

namespace nb = nanobind;

namespace {

nb::dict full_idw_dict_from_host_recipe(const mb::HOSTRecipe& recipe) {
  const auto& idw = recipe.idw();
  const auto& iaips = recipe.iaips();
  const auto& sfov_offsets = recipe.sfov_offsets();

  const nb::dict dict;
  const nb::str x("x");
  const nb::str y("y");

  dict["waferSize"] = idw.wafer_size_nm;

  const nb::dict chip_array;
  chip_array[x] = idw.chip_array.x;
  chip_array[y] = idw.chip_array.y;
  dict["chipArray"] = chip_array;

  const nb::dict chip_pitch;
  chip_pitch[x] = idw.chip_pitch.x_nm;
  chip_pitch[y] = idw.chip_pitch.y_nm;
  dict["chipPitch"] = chip_pitch;

  const nb::dict map_offset;
  map_offset[x] = idw.map_offset.x_nm;
  map_offset[y] = idw.map_offset.y_nm;
  dict["mapOffset"] = map_offset;

  const nb::dict map_origin;
  map_origin[x] = idw.map_origin.x;
  map_origin[y] = idw.map_origin.y;
  dict["mapOrigin"] = map_origin;

  nb::list chip_chip_existences;
  for (const auto& xs : std::views::reverse(idw.chip_existences())) {
    chip_chip_existences.append(xs);
  }
  dict["chipExist"] = chip_chip_existences;

  std::map<unsigned int, std::set<std::pair<short, short>>> chips_by_area;
  for (const auto& msr_point : recipe.idp().msr_points()) {
    chips_by_area[msr_point.area_no].emplace(msr_point.chip.x,
                                             msr_point.chip.y);
  }

  nb::list inspection_areas;
  const nb::str no("no");
  const nb::str chips("chips");
  const nb::str coordinate("coordinate");
  const nb::str pixel_size("pixSize");
  const nb::str mfov_size("mFOVSize");
  const nb::str sfov_size("sFOVSize");

  for (const auto& seqs : std::views::values(recipe.mfov_location().areas())) {
    const auto& seq = seqs.front();
    const auto& [scan] = iaips.at(seq.area_no);
    const nb::dict area;

    area[no] = seq.area_no;

    nb::list chips_;
    for (const auto& [x_, y_] : chips_by_area.at(seq.area_no)) {
      const nb::dict chip;
      chip[x] = x_;
      chip[y] = y_;
      chips_.append(chip);
    }
    area[chips] = chips_;

    nb::list coordinate_;
    coordinate_.append(seq.lower_left.x_nm);
    coordinate_.append(seq.lower_left.y_nm);
    coordinate_.append(seq.upper_right.x_nm);
    coordinate_.append(seq.upper_right.y_nm);
    area[coordinate] = coordinate_;

    area[pixel_size] = scan.nm_per_pixel;

    const nb::dict mfov_size_;
    const auto [width, height] =
        sfov_offsets.mfov_size(scan.sfov_width_nm, scan.sfov_height_nm);
    mfov_size_[x] = std::round(width * 1000.0) / 1000.0;
    mfov_size_[y] = std::round(height * 1000.0) / 1000.0;
    area[mfov_size] = mfov_size_;

    const nb::dict sfov_size_;
    sfov_size_[x] = std::round(scan.sfov_width_nm * 1000.0) / 1000.0;
    sfov_size_[y] = std::round(scan.sfov_height_nm * 1000.0) / 1000.0;
    area[sfov_size] = sfov_size_;

    inspection_areas.append(area);
  }

  dict["inspectionArea"] = inspection_areas;

  return dict;
}

} // namespace

NB_MODULE(_recipe, m) {
  nb::class_<mb::idw::IDW>(m, "IDW")
      .def_ro("wafer_size_nm", &mb::idw::IDW::wafer_size_nm)
      .def_prop_ro(
          "wafer_size_um",
          [](const mb::idw::IDW& idw) { return idw.wafer_size_nm / 1000.0; })
      .def_prop_ro("chip_array",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.chip_array.x, idw.chip_array.y);
                   })
      .def_prop_ro("chip_pitch_nm",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.chip_pitch.x_nm,
                                           idw.chip_pitch.y_nm);
                   })
      .def_prop_ro("chip_pitch_um",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.chip_pitch.x_nm / 1000.0,
                                           idw.chip_pitch.y_nm / 1000.0);
                   })
      .def_prop_ro("map_offset_nm",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.map_offset.x_nm,
                                           idw.map_offset.y_nm);
                   })
      .def_prop_ro("map_offset_um",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.map_offset.x_nm / 1000.0,
                                           idw.map_offset.y_nm / 1000.0);
                   })
      .def_prop_ro("map_origin",
                   [](const mb::idw::IDW& idw) {
                     return nb::make_tuple(idw.map_origin.x, idw.map_origin.y);
                   })
      .def_prop_ro("map_center_nm", [](const mb::idw::IDW& idw) {
        return nb::make_tuple(
            idw.chip_pitch.x_nm * idw.chip_array.x / 2 - idw.map_offset.x_nm,
            idw.chip_pitch.x_nm * idw.chip_array.y / 2 - idw.map_offset.y_nm);
      });

  nb::class_<mb::iaip::IAIP>(m, "IAIP")
      .def_prop_ro(
          "scan_mode",
          [](const mb::iaip::IAIP& iaip) { return iaip.scan.scan_mode.data(); })
      .def_prop_ro("frame",
                   [](const mb::iaip::IAIP& iaip) { return iaip.scan.frame; })
      .def_prop_ro("nm_per_pixel", [](const mb::iaip::IAIP& iaip) {
        return iaip.scan.nm_per_pixel;
      });

  nb::bind_map<mb::HOSTRecipe::IAIPMap>(m, "IAIPMap");

  nb::class_<mb::HOSTRecipe>(m, "HOSTRecipe")
      .def_prop_ro("idw", &mb::HOSTRecipe::idw,
                   nb::rv_policy::reference_internal)
      .def_prop_ro("iaips", &mb::HOSTRecipe::iaips,
                   nb::rv_policy::reference_internal)
      .def("to_full_idw_dict", &full_idw_dict_from_host_recipe);

  m.def("load_host_recipe", &mb::load_host_recipe,
        nb::call_guard<nb::gil_scoped_release>());
}
