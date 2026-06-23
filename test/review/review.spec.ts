import { expect } from "chai";

import { reviewSolidity } from "../../src/review";

describe("reviewSolidity", () => {
  it("reports each deterministic high-risk Solidity pattern", () => {
    const source = `
      contract Unsafe {
        function auth() external view returns (address) { return tx.origin; }
        function proxy(address target, bytes memory payload) external { target.delegatecall(payload); }
        function destroy() external { selfdestruct(payable(msg.sender)); }
        function transfer(address target) external { target.call(\"\"); }
      }
    `;

    const ruleIds = reviewSolidity(source).findings.map((finding) => finding.ruleId);

    expect(ruleIds).to.include.members(["SC001", "SC002", "SC003", "SC004"]);
  });

  it("adds optimization notes for loops and dynamic strings", () => {
    const report = reviewSolidity("contract C { string public name; function f() external { for (uint i; i < 2; i++) {} } }");

    expect(report.optimizationNotes).to.have.length(2);
  });

  it("does not report a clean minimal contract as a critical finding", () => {
    const report = reviewSolidity("contract C { uint256 public value; function set(uint256 next) external { value = next; } }");

    expect(report.findings).to.deep.equal([]);
  });
});
