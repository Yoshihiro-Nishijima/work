#include "recipe.h"

#include <future>
#include <ranges>

namespace mb {

HOSTRecipe load_host_recipe(const std::filesystem::path& tool_data,
                            const std::string_view class_,
                            const std::string_view idw,
                            const std::string_view idp) {
  auto&& recexec = tool_data / "recexec";
  const auto& mfov_location_path = recexec / "mfov_location.txt";
  auto&& idw_path = recexec.append(class_).append("data").append(idw);
  const auto& idp_path = idw_path / idp;

  auto&& sfov_offsets = std::async([&tool_data] {
    return sfov::load_relative_sfov_coordinates_file(
        tool_data / "relative_sfov_coordinates.txt");
  });
  auto&& idw_ =
      std::async([&idw_path] { return idw::load_file(idw_path += ".idw"); });
  auto&& idp_ = std::async([&idp_path] {
    return idp::load_file(std::filesystem::path(idp_path) += ".idp");
  });
  auto&& mfov_location = mfov::load_mfov_location_file(mfov_location_path);

  std::map<unsigned short, iaip::IAIP> iaips;

  for (char name[10] = "IAIP";
       const auto area_no : std::views::keys(mfov_location.areas())) {
    std::sprintf(name + 4, "%04d", area_no);
    iaips.emplace(area_no, iaip::load_file(idp_path / name));
  }

  return {idw_.get(), idp_.get(), std::move(iaips), std::move(mfov_location),
          sfov_offsets.get()};
}

} // namespace mb
