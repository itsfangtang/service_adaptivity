"""Figure 7: the GTFS-to-GMNS BART network (schedule of 11 September 2023), 50 physical stations.
Draws the service links of each line between stations and prints the network counts of Section 2.5."""
import pandas as pd

from _paths import OUT, ROOT
from _style import plt

G = ROOT / "data" / "BART" / "GMNS"
node = pd.read_csv(G / "node.csv"); link = pd.read_csv(G / "link.csv")
xy = node.set_index("node_id")[["x_coord", "y_coord"]]
st = node[node.node_type == "metro_station"]
svc = link[link.link_type_name == "service_links"].copy()
svc["line"] = svc.route_short_name.str.split("-").str[0]
COL = {"Yellow": "#f2c200", "Blue": "#0099d8", "Beige": "#c2b280", "Orange": "#f7941d", "Green": "#4db848", "Red": "#ed1c24"}
WIDTH = {"Yellow": 7.0, "Blue": 5.8, "Beige": 4.8, "Orange": 3.8, "Green": 2.8, "Red": 1.8}   # nested so shared track shows every line
fig, ax = plt.subplots(figsize=(5.5, 6.6))
for line in COL:
    for a, b in zip(svc[svc.line == line].from_node_id, svc[svc.line == line].to_node_id):
        ax.plot([xy.x_coord[a], xy.x_coord[b]], [xy.y_coord[a], xy.y_coord[b]], color=COL[line], lw=WIDTH[line], solid_capstyle="round")
    ax.plot([], [], color=COL[line], lw=4, label=f"{line} line")
ax.scatter(st.x_coord, st.y_coord, s=10, facecolor="white", edgecolor="k", lw=0.6, zorder=5)
LAB = {"RICH": "Richmond", "ANTC": "Antioch", "EMBR": "Embarcadero", "12TH": "12th St Oakland", "DALY": "Daly City",
       "OAKL": "Oakland Airport", "DUBL": "Dublin/Pleasanton", "SFIA": "SFO Airport", "MLBR": "Millbrae", "BERY": "Berryessa"}
for code, name in LAB.items():
    r = st[st.name == code]
    if len(r):
        ax.text(r.x_coord.iloc[0] + 0.012, r.y_coord.iloc[0], name, fontsize=8, fontweight="bold", color="#1b2a4a", va="center")
ax.legend(loc="lower left", fontsize=8)
ax.set_aspect(1 / 0.79); ax.axis("off")
fig.savefig(OUT / "fig07_bart_network.png")
print(f"stations {len(st)}, nodes {len(node)}, links {len(link)} "
      f"(boarding {int((link.link_type_name == 'boarding_links').sum())}, alighting {int((link.link_type_name == 'deboarding_links').sum())}, "
      f"service {len(svc)})")
